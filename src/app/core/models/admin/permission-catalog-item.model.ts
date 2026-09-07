/** One row of the code-seeded permission catalog — feeds the role-form's grouped checkbox matrix. */
export interface PermissionCatalogItem {
  id: number;
  name: string;
  label: string;
  group: string | null;
  /** Scope/impact explanation shown via the role-form's per-permission help tooltip. */
  description: string | null;
}
