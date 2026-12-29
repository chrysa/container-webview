export interface HateoasLink {
  href: string
}

export interface WithLinks {
  _links?: Record<string, HateoasLink>
}

export interface LoginRequest {
  username: string
  password: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
  username: string
}

export interface ServiceModel {
  name: string
  image: string | null
  ports: string[]
  volumes: string[]
  environment: Record<string, string>
  networks: string[]
  depends_on: string[]
}

export interface ProjectModel extends WithLinks {
  id: string
  name: string
  path: string
  compose_file: string
  services: ServiceModel[]
  networks: string[]
}

/** `null` : mesure non fournie par Docker ; `0` est toujours un zéro mesuré. */
export interface ServiceMetrics extends WithLinks {
  service: string
  container_id: string
  status: string
  cpu_percent: number | null
  mem_usage_mb: number | null
  mem_limit_mb: number | null
  mem_percent: number | null
  net_rx_mb: number | null
  net_tx_mb: number | null
  block_read_mb: number | null
  block_write_mb: number | null
}

export interface Alert extends WithLinks {
  id: string
  project: string
  service: string
  level: 'info' | 'warning' | 'critical'
  message: string
  timestamp: string
}

export interface GraphNode {
  id: string
  type: string
  position: { x: number; y: number }
  data: Record<string, unknown>
}

export interface GraphEdge {
  id: string
  source: string
  target: string
  label?: string
}

export interface TopologyGraph extends WithLinks {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export interface ActionResponse {
  service: string
  action: string
  status: string
  message: string
}
