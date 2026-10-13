import { Dossier } from '../../core/models/dossier/dossier.model';
import { Fichier } from '../../core/models/fichier/fichier.model';
import { Titulaire } from '../../core/models/titulaire/titulaire.model';
import { Vehicle } from '../../core/models/vehicle/vehicle.model';
import { vehicleTypeLabel } from '../../core/utils/vehicle-type.util';
import { DocumentStatus, worstStatus } from './documents/portal-documents.util';
import { portalStateView } from './portal-status.util';

/** A document held for a titulaire — one row per document type, with its worst status among the dossiers it serves. */
export interface TitulairePiece {
  fichierId: number;
  label: string;
  status: DocumentStatus | null;
}

/** The vehicles registered to a titulaire (the list endpoint already scopes both sides to the connected client). */
export function vehiclesOfTitulaire(titulaire: Titulaire, vehicles: Vehicle[]): Vehicle[] {
  return vehicles.filter((v) => v.titulaireId === titulaire.id || v.titulaire?.id === titulaire.id);
}

/** Démarches run on those vehicles, newest first as the server sends them. */
export function dossiersOfVehicles(vehicleIds: Set<number>, dossiers: Dossier[]): Dossier[] {
  return dossiers.filter((d) => vehicleIds.has(d.vehicleId));
}

/** Files attached to one of those vehicles (through a dossier or an échéance), one piece per file and document type. */
export function piecesOfVehicles(vehicleIds: Set<number>, fichiers: Fichier[]): TitulairePiece[] {
  const pieces: TitulairePiece[] = [];
  for (const fichier of fichiers) {
    const usages = (fichier.usages ?? []).filter((u) => u.vehicleId !== undefined && vehicleIds.has(u.vehicleId));
    const labels = new Set(usages.map((u) => u.documentTypeLabel ?? fichier.nomOriginal));
    for (const label of labels) {
      const same = usages.filter((u) => (u.documentTypeLabel ?? fichier.nomOriginal) === label);
      pieces.push({ fichierId: fichier.id, label, status: worstStatus(same) });
    }
  }
  return pieces;
}

/**
 * Everything a client can reasonably type to find a titulaire, as one flat list for `matchesSearch()`:
 * identity (name, contact, address, type, "Vous"), its vehicles (plate, marque, modèle, VIN, type, year),
 * the démarches run on them (reference, label, state) and the documents held (type labels).
 */
export function titulaireSearchFields(titulaire: Titulaire, vehicles: Vehicle[], dossiers: Dossier[], fichiers: Fichier[]): string[] {
  const own = vehiclesOfTitulaire(titulaire, vehicles);
  const ids = new Set(own.map((v) => v.id));

  return [
    titulaire.displayName,
    titulaire.nom,
    titulaire.prenom,
    titulaire.nomLegal,
    titulaire.email,
    titulaire.telephone,
    titulaire.adresse,
    titulaireTypeLabel(titulaire.type),
    titulaire.isSelf ? 'Vous' : null,
    ...own.flatMap((v) => [v.immatriculation, v.marque, v.modele, v.vin, vehicleTypeLabel(v.type), v.dateMiseEnCirculation?.slice(0, 4)]),
    ...dossiersOfVehicles(ids, dossiers).flatMap((d) => [d.reference, d.processTemplate?.label, portalStateView(d).label]),
    ...piecesOfVehicles(ids, fichiers).map((p) => p.label),
  ].filter((f): f is string => !!f);
}

export function titulaireInitials(displayName: string): string {
  const words = displayName.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[1][0] : '')).toUpperCase() || '?';
}

export function titulaireTypeLabel(type: Titulaire['type']): string | null {
  return type === 'professionnel' ? 'Professionnel' : type === 'particulier' ? 'Particulier' : null;
}
