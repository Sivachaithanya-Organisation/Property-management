# HomeFinder – Rental & Property Management (NoBroker-style)

Owners register and list properties for **rent or sale**; customers browse listings and **contact the owner**.

**Stack:** React 18 + Vite (JavaScript) · Node.js + Express · MongoDB · JWT auth · Multer image uploads · Docker · Helm

## Features

- Register / login (JWT, bcrypt-hashed passwords)
- Owners: post, edit, close/reopen and delete listings, with up to 8 photos each
- Customers: search and filter (city, keyword, rent/sale, type, bedrooms, price), sort, paginate
- Property detail page with gallery, facts and amenities
- Owner phone/email are shown only to logged-in users, who can also send an enquiry
- Owners see all enquiries on their listings in the "Enquiries" page

## Repository layout

```
homefinder/
├── backend/      Express API + its own Dockerfile
├── frontend/     React app + its own Dockerfile (nginx)
└── helm/homefinder/   Helm chart (backend, frontend, MongoDB, ingress)
```

## 1. Build the images

Each service has its own Dockerfile.

```bash
docker build -t <registry>/homefinder-backend:1.0.0  ./backend
docker build -t <registry>/homefinder-frontend:1.0.0 ./frontend

docker push <registry>/homefinder-backend:1.0.0
docker push <registry>/homefinder-frontend:1.0.0
```

### Image details

| Image | Port | Runtime config |
|---|---|---|
| backend | 5000 | `MONGO_URI`, `JWT_SECRET`, `PORT`, `UPLOAD_DIR` (default `/app/uploads`), `CORS_ORIGIN` (optional) |
| frontend | 80 | `BACKEND_URL` (default `http://backend:5000`) – nginx proxies `/api` and `/uploads` here |

The backend runs as the non-root `node` user and exposes `GET /api/health`. Uploaded photos are written to `UPLOAD_DIR`, so mount a volume there.

Quick standalone test with plain Docker:

```bash
docker network create hf
docker run -d --name mongo --network hf mongo:7
docker run -d --name backend --network hf -e MONGO_URI=mongodb://mongo:27017/homefinder \
  -e JWT_SECRET=dev-secret -v hf_uploads:/app/uploads <registry>/homefinder-backend:1.0.0
docker run -d --name frontend --network hf -p 8080:80 <registry>/homefinder-frontend:1.0.0
# open http://localhost:8080
```

## 2. Deploy with Helm

Prerequisites: a Kubernetes cluster, `kubectl`, `helm` 3, and an ingress controller (e.g. ingress-nginx).

```bash
helm install homefinder ./helm/homefinder \
  --namespace homefinder --create-namespace \
  --set backend.image.repository=<registry>/homefinder-backend \
  --set frontend.image.repository=<registry>/homefinder-frontend \
  --set ingress.host=homefinder.example.com
```

Upgrade after pushing new image tags:

```bash
helm upgrade homefinder ./helm/homefinder -n homefinder \
  --reuse-values --set backend.image.tag=1.0.1 --set frontend.image.tag=1.0.1
```

Uninstall: `helm uninstall homefinder -n homefinder`
(The uploads PVC is annotated `helm.sh/resource-policy: keep`, so photos survive an uninstall. Delete it manually if you want it gone. The MongoDB PVC created by the StatefulSet is also kept by Kubernetes.)

### Chart configuration (`helm/homefinder/values.yaml`)

| Value | Default | Purpose |
|---|---|---|
| `backend.image.*`, `frontend.image.*` | local names, tag `1.0.0` | Image repository / tag / pull policy |
| `imagePullSecrets` | `[]` | Private registry credentials |
| `backend.persistence.enabled/size/storageClass/existingClaim` | `true / 5Gi / "" / ""` | Volume for uploaded photos |
| `backend.replicaCount` | `1` | Use >1 only with a `ReadWriteMany` volume (or object storage) |
| `mongodb.enabled` | `true` | Deploy a single-instance MongoDB StatefulSet |
| `mongodb.externalUri` | `""` | Use your own MongoDB (set `mongodb.enabled=false`) |
| `auth.jwtSecret` | auto-generated | Token signing secret; generated once and kept across upgrades |
| `auth.existingSecret` | `""` | Use your own Secret with keys `jwt-secret` (and `mongo-uri` for external MongoDB) |
| `ingress.*` | enabled, class `nginx`, host `homefinder.local` | Host, TLS, annotations |

Examples:

```bash
# external / managed MongoDB (recommended for production)
helm install homefinder ./helm/homefinder -n homefinder --create-namespace \
  --set mongodb.enabled=false \
  --set mongodb.externalUri='mongodb+srv://user:pass@cluster0.example.mongodb.net/homefinder'

# TLS with cert-manager
helm install homefinder ./helm/homefinder -n homefinder --create-namespace \
  --set ingress.host=homefinder.example.com \
  --set ingress.annotations."cert-manager\.io/cluster-issuer"=letsencrypt \
  --set ingress.tls[0].secretName=homefinder-tls \
  --set ingress.tls[0].hosts[0]=homefinder.example.com
```

Without an ingress controller, try it with a port-forward:

```bash
helm install homefinder ./helm/homefinder -n homefinder --create-namespace --set ingress.enabled=false
kubectl -n homefinder port-forward svc/homefinder-frontend 8080:80
```

Validate the chart before installing: `helm lint ./helm/homefinder` and `helm template homefinder ./helm/homefinder`.

## Run locally without containers

Requires Node 18+ and a MongoDB instance.

```bash
cd backend  && cp .env.example .env && npm install && npm run dev     # API on :5000
cd frontend && npm install && npm run dev                              # http://localhost:5173
```

## API overview

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /api/auth/register | – | Create account |
| POST | /api/auth/login | – | Login, returns JWT |
| GET | /api/auth/me | ✔ | Current user |
| GET | /api/properties | – | Search/filter active listings |
| GET | /api/properties/:id | optional | Detail (owner contact only if logged in) |
| POST | /api/properties | ✔ | Create listing (multipart, `images`) |
| PUT | /api/properties/:id | ✔ owner | Update listing |
| DELETE | /api/properties/:id | ✔ owner | Delete listing |
| GET | /api/properties/mine/list | ✔ | My listings |
| GET | /api/properties/mine/enquiries | ✔ | Enquiries I received |
| POST | /api/properties/:id/enquiries | ✔ | Send enquiry to owner |
| GET | /api/health | – | Liveness/readiness check |

## Production notes

- Prefer a managed or replicated MongoDB over the bundled single-instance StatefulSet.
- For more than one backend replica, move photo storage to S3-compatible object storage or use a `ReadWriteMany` volume.
- Terminate TLS at the ingress.
- Next ideas: email/SMS enquiry notifications, shortlist/favourites, map view, admin moderation.
