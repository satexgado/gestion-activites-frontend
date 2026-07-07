/** Fine-grained permissions checked via role-permissions map. */
export enum Permission {
  DashboardRead = 'dashboard:read',
  ClientsRead = 'clients:read',
  ClientsWrite = 'clients:write',
  VehiclesRead = 'vehicles:read',
  VehiclesWrite = 'vehicles:write',
  DossiersRead = 'dossiers:read',
  DossiersWrite = 'dossiers:write',
  DocumentTypesManage = 'document-types:manage',
  ProcessTemplatesManage = 'process-templates:manage',
  PortalRead = 'portal:read',
  PortalUpload = 'portal:upload',
}
