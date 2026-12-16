# Lab 1: Run Kubernetes locally with Minikube

Create a local Kubernetes cluster using Minikube and the Docker driver, inspect the node and system pods, and access the Kubernetes dashboard.

## Prerequisites

- Ubuntu with `sudo` access, an internet connection, and a running systemd service manager.
- At least 2 CPUs, 2 GB of available memory, and sufficient free disk space. The larger example uses 4 CPUs and 4 GB of memory.
- Run Minikube as your normal user, not with `sudo`.

## 1. Install utilities and Docker

```bash
sudo apt update
sudo apt install -y curl wget ca-certificates conntrack
docker --version
```

If the last command reports that Docker is not installed, install it:

```bash
sudo apt install -y docker.io
```

Start Docker and allow your user to access it:

```bash
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"
```

Log out and back in to activate the group membership, or start a new shell with:

```bash
newgrp docker
```

Continue in that new shell and verify Docker:

```bash
docker run --rm hello-world
```

**Security:** Membership in the `docker` group grants root-equivalent privileges. Only grant it to trusted users.

## 2. Install kubectl

`kubectl` is the command-line client for the Kubernetes API server. Download the latest stable binary and its checksum for your architecture in a temporary directory:

```bash
cd "$(mktemp -d)"
KUBECTL_VERSION="$(curl -fsSL https://dl.k8s.io/release/stable.txt)"
ARCH="$(dpkg --print-architecture)"
curl -fLO "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/${ARCH}/kubectl"
curl -fLO "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/${ARCH}/kubectl.sha256"
printf '%s  kubectl\n' "$(cat kubectl.sha256)" | sha256sum --check
```

Only install if the checksum reports `kubectl: OK`:

```bash
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl
kubectl version --client
```

## 3. Install Minikube

Minikube creates a local Kubernetes cluster for learning and development. From the same temporary directory:

```bash
ARCH="$(dpkg --print-architecture)"
curl -fLO "https://storage.googleapis.com/minikube/releases/latest/minikube-linux-${ARCH}"
sudo install -o root -g root -m 0755 "minikube-linux-${ARCH}" /usr/local/bin/minikube
minikube version
```

The downloads are no longer needed after installation; remove the temporary directory when you are finished with it.

## 4. Start the cluster

Run one of these commands as your normal user:

```bash
minikube start --driver=docker
```

To set resources explicitly, use either:

```bash
minikube start --driver=docker --cpus=4 --memory=4096
```

or, for a smaller machine:

```bash
minikube start --driver=docker --cpus=2 --memory=2048
```

`--driver=docker` runs the node in Docker; `--cpus` and `--memory` set its CPU count and memory in MB. The first start downloads images and can take several minutes. Minikube configures kubectl to use the new cluster; check the current context with `kubectl config current-context` before issuing commands.

## 5. Verify the cluster

```bash
kubectl get nodes
kubectl cluster-info
minikube status
kubectl get pods -A
docker ps
```

`kubectl get nodes` should show the `minikube` control-plane node in `Ready` status. `minikube status` should report the host, kubelet, and API server as `Running` and kubeconfig as `Configured`. System pods may take a little time to become ready.

Inspect the node in more detail:

```bash
kubectl describe node minikube
kubectl get nodes -o wide
```

The wide view includes additional information such as the node IP and operating system.

## 6. Open the dashboard

```bash
minikube dashboard
```

Alternatively, print a local URL:

```bash
minikube dashboard --url
```

Open the printed URL in a browser on the same machine. Keep that command running while using the dashboard; press `Ctrl+C` to stop it. On a remote or headless machine, a local browser or an explicitly configured tunnel is needed.

## 7. Manage and clean up

```bash
minikube stop
minikube start
minikube status
```

Stopping preserves the cluster and its data for a later restart. To permanently delete the cluster and its locally stored data, run:

```bash
minikube delete
```

This does not uninstall Docker, kubectl, or Minikube.