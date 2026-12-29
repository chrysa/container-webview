# src/features

Modules fonctionnels — composants React spécifiques à un domaine métier de l'application.

## Structure

```
features/
├── projects/              # Liste des projets, du plus urgent au plus calme
├── services/              # Tableau des services : état, mesures, actions et confirmation
├── alerts/                # Alertes, triées par gravité et traduites
└── topology/              # (futur) Graphe de topologie des services
```

## Conventions

- Un dossier par domaine fonctionnel.
- Les composants peuvent appeler les hooks React Query via `@/api/docker/`.
- `alerts` peut être importé par les autres features ; sinon, composer dans les pages.
