import { Dossier } from '../../core/models/dossier/dossier.model';
import { Fichier } from '../../core/models/fichier/fichier.model';
import { Titulaire } from '../../core/models/titulaire/titulaire.model';
import { Vehicle } from '../../core/models/vehicle/vehicle.model';
import { matchesSearch } from '../../core/utils/normalize-for-search.util';
import { dossiersOfVehicles, piecesOfVehicles, titulaireInitials, titulaireSearchFields, vehiclesOfTitulaire } from './portal-titulaires.util';

const titulaire = (over: Partial<Titulaire>): Titulaire => ({ id: 1, displayName: 'Martin Claire', ...over }) as Titulaire;
const vehicle = (over: Partial<Vehicle>): Vehicle => ({ id: 1, marque: 'Renault', modele: 'Clio', ...over }) as Vehicle;

describe('vehiclesOfTitulaire', () => {
  it('matches on titulaireId or the embedded titulaire', () => {
    const vehicles = [vehicle({ id: 1, titulaireId: 5 }), vehicle({ id: 2, titulaire: { id: 5, displayName: 'X' } }), vehicle({ id: 3, titulaireId: 6 })];
    expect(vehiclesOfTitulaire(titulaire({ id: 5 }), vehicles).map((v) => v.id)).toEqual([1, 2]);
  });
});

describe('dossiersOfVehicles', () => {
  it('keeps only the démarches run on the given vehicles', () => {
    const dossiers = [{ id: 1, vehicleId: 10 }, { id: 2, vehicleId: 11 }] as Dossier[];
    expect(dossiersOfVehicles(new Set([10]), dossiers).map((d) => d.id)).toEqual([1]);
  });
});

describe('piecesOfVehicles', () => {
  const fichier = (usages: Fichier['usages']): Fichier => ({ id: 7, nomOriginal: 'scan.pdf', usages }) as Fichier;

  it('groups usages by document type with the worst status, ignoring other vehicles', () => {
    const pieces = piecesOfVehicles(
      new Set([10]),
      [
        fichier([
          { vehicleId: 10, documentTypeLabel: 'Carte grise', statut: 'valide' },
          { vehicleId: 10, documentTypeLabel: 'Carte grise', statut: 'rejete' },
          { vehicleId: 99, documentTypeLabel: 'Assurance', statut: 'valide' },
        ]),
      ]
    );
    expect(pieces).toEqual([{ fichierId: 7, label: 'Carte grise', status: 'rejete' }]);
  });

  it('returns nothing for a file attached to no vehicle of the titulaire', () => {
    expect(piecesOfVehicles(new Set([10]), [fichier([{ vehicleId: 11, documentTypeLabel: 'Carte grise' }]), fichier(undefined)])).toEqual([]);
  });
});

describe('titulaireSearchFields', () => {
  const claire = titulaire({
    id: 5,
    displayName: 'Martin Claire',
    nom: 'Martin',
    prenom: 'Claire',
    email: 'claire@example.com',
    telephone: '0611000001',
    adresse: '2 rue du Four, 21000 Dijon',
    type: 'professionnel' as Titulaire['type'],
  });
  const me = titulaire({ id: 1, displayName: 'Dupont Jean', isSelf: true });
  const vehicles = [
    vehicle({ id: 10, titulaireId: 5, immatriculation: 'BA-101-AA', marque: 'Peugeot', modele: '3008', vin: 'VF3MCYHZRLS000104', type: 'moto' as Vehicle['type'], dateMiseEnCirculation: '2018-12-14' }),
    vehicle({ id: 11, titulaireId: 1, immatriculation: 'ZZ-999-ZZ', marque: 'Tesla', modele: 'Model 3' }),
  ];
  const dossiers = [
    { id: 1, vehicleId: 10, reference: 'DOS-00536', clientState: 'en_cours', statut: 'en_cours', processTemplate: { label: 'Duplicata carte grise' } },
    { id: 2, vehicleId: 11, reference: 'DOS-00999', clientState: 'termine', statut: 'finalise', processTemplate: { label: 'Immatriculation neuve' } },
  ] as unknown as Dossier[];
  const fichiers = [{ id: 7, nomOriginal: 'scan.pdf', usages: [{ vehicleId: 10, documentTypeLabel: 'Assurance', statut: 'valide' }] }] as Fichier[];

  const finds = (t: Titulaire, query: string) => matchesSearch(titulaireSearchFields(t, vehicles, dossiers, fichiers), query);

  it.each([
    ['name, in any order', 'claire martin'],
    ['accents', 'martín'],
    ['e-mail', 'claire@example'],
    ['phone', '0611000001'],
    ['address', 'dijon'],
    ['type', 'professionnel'],
    ['plate without dashes', 'ba101aa'],
    ['marque', 'peugeot'],
    ['modèle', '3008'],
    ['VIN fragment', 'mcyhz'],
    ['vehicle type', 'moto'],
    ['year', '2018'],
    ['démarche reference', 'dos-00536'],
    ['démarche label', 'duplicata'],
    ['démarche state', 'en cours'],
    ['document type', 'assurance'],
    ['several fields at once', 'dijon peugeot assurance'],
    ['empty query', ''],
  ])('finds a titulaire by %s', (_label, query) => {
    expect(finds(claire, query)).toBe(true);
  });

  it('does not look at what belongs to another titulaire', () => {
    expect(finds(claire, 'tesla')).toBe(false);
    expect(finds(claire, 'dos-00999')).toBe(false);
    expect(finds(claire, 'zzz')).toBe(false);
  });

  it('finds the client themself with "vous", and nobody else with it', () => {
    expect(finds(me, 'vous')).toBe(true);
    expect(finds(me, 'tesla')).toBe(true);
    expect(finds(claire, 'vous')).toBe(false);
  });
});

describe('titulaireInitials', () => {
  it('uses the first letters of the first two words', () => {
    expect(titulaireInitials('Martin Claire')).toBe('MC');
    expect(titulaireInitials('Location')).toBe('L');
    expect(titulaireInitials('')).toBe('?');
  });
});
