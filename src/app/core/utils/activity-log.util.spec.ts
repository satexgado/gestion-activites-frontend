import { actionLabel, actionVariant } from './activity-log.util';

describe('actionLabel', () => {
  it('labels the actions recorded by the security hardening in French', () => {
    expect(actionLabel('auth:login-failed')).toBe('Échec de connexion');
    expect(actionLabel('fichiers:downloaded')).toBe('Fichier consulté');
    expect(actionLabel('exports:downloaded')).toBe('Export téléchargé');
  });

  it('keeps the verb labels for the other actions and humanises unknown verbs', () => {
    expect(actionLabel('dossiers:reassigned')).toBe('Réassigné');
    expect(actionLabel('auth:login')).toBe('Connexion');
    expect(actionLabel('dossiers:prix-updated')).toBe('Prix modifié');
    expect(actionLabel('x:some-new-verb')).toBe('some new verb');
  });
});

describe('actionVariant', () => {
  it('flags a failed sign-in as danger, not as an ordinary login', () => {
    expect(actionVariant('auth:login-failed')).toBe('danger');
    expect(actionVariant('auth:login')).toBe('info');
    expect(actionVariant('clients:deleted')).toBe('danger');
  });
});
