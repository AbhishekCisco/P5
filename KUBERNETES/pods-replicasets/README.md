# Lab 2: Kubernetes Pods and ReplicaSets

Learn how Kubernetes runs containers in Pods, compare imperative and declarative resource creation, and observe a ReplicaSet replacing a deleted Pod.

## Prerequisites

Complete [Lab 1](../minikube-docker/README.md) and start the Minikube cluster. Run the commands from this directory. They create resources in the `default` namespace; check that it does not already contain an `nginx-pod`, an `nginx-replicaset`, or unrelated Pods labeled `app=nginx-rs` before starting.

```bash
kubectl config current-context
kubectl get nodes
kubectl -n default get pods,replicasets
kubectl -n default get pods -l app=nginx-rs
```

Confirm that the context is `minikube` and the node is `Ready`. Initial image downloads can take a few minutes.

## 1. Clusters and nodes

A Kubernetes cluster is a collection of machines that work together to run and manage containerized applications. It has a control plane and one or more nodes. A node is a physical or virtual machine in the cluster that can run workloads; Minikube uses a single node for this lab.

```bash
kubectl get nodes
kubectl describe node minikube
kubectl get nodes -o wide
```

The detailed view includes conditions and allocated resources. The wide view includes the node's IP address and operating system.

## 2. Pods

A Pod is the smallest deployable unit in Kubernetes. It contains one or more containers that share networking and can share storage. A single main application container per Pod is common; a multi-container Pod might combine an application with a log agent. Containers in the same Pod can communicate over `localhost`, while different Pods generally have different IP addresses.

## 3. Create a Pod imperatively

```bash
kubectl -n default run nginx-pod --image=nginx:alpine
kubectl -n default get pods
kubectl -n default describe pod nginx-pod
kubectl -n default get pods -o wide
kubectl -n default logs nginx-pod
```

`kubectl` is the Kubernetes CLI; `run` creates the Pod named `nginx-pod`, and `--image` selects the `nginx:alpine` container image. Wait until the Pod shows `1/1 Running`; `describe` includes events useful for diagnosing startup problems. The wide view shows its Pod IP.

Enter its container:

```bash
kubectl -n default exec -it nginx-pod -- sh
```

This is similar to `docker exec -it container-name sh`. Inside the container, run:

```sh
ls
hostname
exit
```

Forward a local port to Nginx:

```bash
kubectl -n default port-forward pod/nginx-pod 8080:80
```

Open <http://localhost:8080/> on the same machine and look for the Nginx welcome page. Keep the command running while accessing the page; press `Ctrl+C` to stop it. Choose a different local port, such as `8081:80`, if 8080 is already in use.

Delete the imperative Pod before creating the declarative Pod with the same name:

```bash
kubectl -n default delete pod nginx-pod
```

## 4. Create a Pod declaratively

Imperative commands directly create resources and are convenient for quick experiments. Declarative configuration describes the desired state in YAML, can be stored in Git, and can be reapplied for repeatable management.

The included [pod.yaml](pod.yaml) defines the same Pod with an Nginx container. Apply and inspect it:

```bash
kubectl -n default apply -f pod.yaml
kubectl -n default get pods
```

| YAML property | Meaning |
|---|---|
| `apiVersion` | API version used by the resource. |
| `kind` | Type of Kubernetes resource. |
| `metadata` | Resource name, labels, and other metadata. |
| `spec` | Desired resource configuration. |
| `containers` | Containers running in the Pod. |
| `image` | Container image to run. |
| `containerPort` | Port used by the application inside the container. |

YAML indentation is significant: use spaces, not tabs. `containerPort` documents the container port; it does not expose the application outside the Pod.

Clean up:

```bash
kubectl -n default delete -f pod.yaml
```

## 5. Create a ReplicaSet

A ReplicaSet maintains the configured number of matching Pods. If a Pod is deleted, the controller creates a replacement. In practice, Deployments normally manage ReplicaSets for applications; this exercise uses a ReplicaSet directly to show how it works.

The included [replicaset.yaml](replicaset.yaml) requests three Nginx replicas. Its selector must match the Pod template's `app: nginx-rs` label.

```bash
kubectl -n default apply -f replicaset.yaml
kubectl -n default get rs
kubectl -n default get pods -l app=nginx-rs
```

Wait for all three Pods to show `1/1 Running`. Their generated names will differ from one run to another. Select one of this lab's Pods and delete it:

```bash
POD="$(kubectl -n default get pods -l app=nginx-rs -o jsonpath='{.items[0].metadata.name}')"
printf 'Deleting %s\n' "$POD"
kubectl -n default delete pod "$POD"
kubectl -n default get pods -l app=nginx-rs
```

The ReplicaSet creates a replacement with a different name. It may take a short time to reach `Running`; this automatic replacement is an example of self-healing.

Remove the ReplicaSet and its Pods:

```bash
kubectl -n default delete -f replicaset.yaml
```