import { useEffect, useState } from 'react';
import { Building2, MapPin, Map, Plus, X, Pencil, Check, Ban, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import type { PointRelais, ZoneLivraison } from '../types/recuperation';

type Section = 'entreprise' | 'points-relais' | 'zones-livraison';

interface SectionDef {
  id: Section;
  titre: string;
  description: string;
  icone: React.ComponentType<{ size?: number; className?: string }>;
}

const SECTIONS: SectionDef[] = [
  {
    id: 'entreprise',
    titre: 'Entreprise',
    description: 'Nom et informations générales',
    icone: Building2,
  },
  {
    id: 'points-relais',
    titre: 'Points relais',
    description: 'Lieux de retrait pour les clients',
    icone: MapPin,
  },
  {
    id: 'zones-livraison',
    titre: 'Zones de livraison',
    description: 'Tarification par zone géographique',
    icone: Map,
  },
];

export default function ParametresPage() {
  const [section, setSection] = useState<Section | null>(null);

  if (section) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        {/* Fil d'ariane */}
        <button
          onClick={() => setSection(null)}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 mb-5 transition-colors"
        >
          Paramètres
          <ChevronRight size={12} />
          <span className="text-gray-700 font-medium">
            {SECTIONS.find((s) => s.id === section)?.titre}
          </span>
        </button>

        {section === 'entreprise'    && <SectionEntreprise />}
        {section === 'points-relais' && <SectionPointsRelais />}
        {section === 'zones-livraison' && <SectionZones />}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h2 className="text-base font-semibold text-gray-900 mb-1">Paramètres</h2>
      <p className="text-sm text-gray-500 mb-6">Configuration générale de l'application.</p>

      <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden">
        {SECTIONS.map(({ id, titre, description, icone: Icone }) => (
          <button
            key={id}
            onClick={() => setSection(id)}
            className="w-full flex items-center gap-4 px-5 py-4 bg-white hover:bg-gray-50 transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
              <Icone size={17} className="text-gray-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900">{titre}</p>
              <p className="text-xs text-gray-500 mt-0.5">{description}</p>
            </div>
            <ChevronRight size={15} className="text-gray-400 flex-shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Entreprise ───────────────────────────────────────────────────────────────

interface EntrepriseData { id: string; nom: string; slug: string; }

function SectionEntreprise() {
  const [entreprise, setEntreprise] = useState<EntrepriseData | null>(null);
  const [chargement, setChargement] = useState(true);
  const [edition, setEdition] = useState(false);
  const [nom, setNom] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    api.get<{ data: EntrepriseData }>('/entreprise')
      .then((r) => {
        setEntreprise(r.data);
        setNom(r.data.nom);
      })
      .finally(() => setChargement(false));
  }, []);

  async function sauvegarder() {
    setEnvoi(true);
    setErreur('');
    try {
      const r = await api.put<{ data: EntrepriseData }>('/entreprise', { nom });
      setEntreprise(r.data);
      setEdition(false);
    } catch (e: unknown) {
      setErreur(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setEnvoi(false);
    }
  }

  if (chargement) return <p className="text-sm text-gray-400 py-4">Chargement…</p>;
  if (!entreprise) return null;

  return (
    <div className="space-y-5">
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
          <span className="text-sm font-medium text-gray-900">Informations générales</span>
          {!edition && (
            <button
              onClick={() => setEdition(true)}
              className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 transition-colors"
            >
              <Pencil size={12} />
              Modifier
            </button>
          )}
        </div>

        <div className="px-5 py-4 space-y-4">
          {edition ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Nom de l'entreprise</label>
                <input
                  type="text"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire"
                />
              </div>
              {erreur && <p className="text-xs text-red-600">{erreur}</p>}
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => { setEdition(false); setNom(entreprise.nom); setErreur(''); }}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={sauvegarder}
                  disabled={!nom.trim() || envoi}
                  className="px-4 py-1.5 text-xs font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-50 transition-colors"
                >
                  {envoi ? 'Sauvegarde…' : 'Sauvegarder'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <LigneDetail label="Nom" valeur={entreprise.nom} />
              <LigneDetail label="Identifiant (slug)" valeur={entreprise.slug} mono />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Points relais ────────────────────────────────────────────────────────────

function SectionPointsRelais() {
  const [items, setItems] = useState<PointRelais[]>([]);
  const [chargement, setChargement] = useState(true);
  const [ajout, setAjout] = useState(false);
  const [modificationId, setModificationId] = useState<string | null>(null);
  const [nom, setNom] = useState('');
  const [adresse, setAdresse] = useState('');
  const [ville, setVille] = useState('');
  const [frais, setFrais] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    api.get<{ data: PointRelais[] }>('/points-relais')
      .then((r) => setItems(r.data))
      .finally(() => setChargement(false));
  }, []);

  function ouvrerAjout() {
    setNom(''); setAdresse(''); setVille(''); setFrais('');
    setModificationId(null);
    setAjout(true);
  }

  function ouvrerModif(item: PointRelais) {
    setNom(item.nom); setAdresse(item.adresse ?? '');
    setVille(item.ville ?? ''); setFrais(item.frais);
    setAjout(false);
    setModificationId(item.id);
  }

  function annuler() { setAjout(false); setModificationId(null); }

  async function soumettre() {
    const body = { nom, adresse: adresse || null, ville: ville || null, frais: parseFloat(frais) };
    setEnvoi(true);
    try {
      if (ajout) {
        const r = await api.post<{ data: PointRelais }>('/points-relais', body);
        setItems((prev) => [...prev, r.data]);
      } else if (modificationId) {
        const r = await api.put<{ data: PointRelais }>(`/points-relais/${modificationId}`, body);
        setItems((prev) => prev.map((x) => (x.id === modificationId ? r.data : x)));
      }
      annuler();
    } finally { setEnvoi(false); }
  }

  async function toggleActif(item: PointRelais) {
    const r = await api.patch<{ data: PointRelais }>(`/points-relais/${item.id}/actif`, {});
    setItems((prev) => prev.map((x) => (x.id === item.id ? r.data : x)));
  }

  const valide = nom.trim() && frais !== '' && !isNaN(parseFloat(frais));

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">
          Endroits où les clients peuvent récupérer leurs colis, avec frais configurables.
        </p>
        <button
          onClick={ouvrerAjout}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce transition-colors"
        >
          <Plus size={13} />
          Ajouter
        </button>
      </div>

      {(ajout || modificationId) && (
        <FormPointRelais
          nom={nom} setNom={setNom}
          adresse={adresse} setAdresse={setAdresse}
          ville={ville} setVille={setVille}
          frais={frais} setFrais={setFrais}
          titre={ajout ? 'Nouveau point relais' : 'Modifier'}
          valide={!!valide} envoi={envoi}
          onSoumettre={soumettre} onAnnuler={annuler}
        />
      )}

      {chargement ? (
        <p className="text-sm text-gray-400 py-4 text-center">Chargement…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-gray-400 py-8 text-center">Aucun point relais configuré.</p>
      ) : (
        <ListeItems
          items={items.map((item) => ({
            id: item.id,
            titre: item.nom,
            sousTitre: [item.adresse, item.ville].filter(Boolean).join(', ') || 'Pas d\'adresse',
            valeur: `${item.frais} $`,
            actif: item.actif,
          }))}
          onModifier={(id) => { const i = items.find((x) => x.id === id); if (i) ouvrerModif(i); }}
          onToggle={(id) => { const i = items.find((x) => x.id === id); if (i) toggleActif(i); }}
        />
      )}
    </div>
  );
}

// ─── Zones de livraison ───────────────────────────────────────────────────────

function SectionZones() {
  const [items, setItems] = useState<ZoneLivraison[]>([]);
  const [chargement, setChargement] = useState(true);
  const [ajout, setAjout] = useState(false);
  const [modificationId, setModificationId] = useState<string | null>(null);
  const [nom, setNom] = useState('');
  const [description, setDescription] = useState('');
  const [frais, setFrais] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    api.get<{ data: ZoneLivraison[] }>('/zones-livraison')
      .then((r) => setItems(r.data))
      .finally(() => setChargement(false));
  }, []);

  function ouvrerAjout() {
    setNom(''); setDescription(''); setFrais('');
    setModificationId(null);
    setAjout(true);
  }

  function ouvrerModif(item: ZoneLivraison) {
    setNom(item.nom); setDescription(item.description ?? ''); setFrais(item.frais);
    setAjout(false);
    setModificationId(item.id);
  }

  function annuler() { setAjout(false); setModificationId(null); }

  async function soumettre() {
    const body = { nom, description: description || null, frais: parseFloat(frais) };
    setEnvoi(true);
    try {
      if (ajout) {
        const r = await api.post<{ data: ZoneLivraison }>('/zones-livraison', body);
        setItems((prev) => [...prev, r.data]);
      } else if (modificationId) {
        const r = await api.put<{ data: ZoneLivraison }>(`/zones-livraison/${modificationId}`, body);
        setItems((prev) => prev.map((x) => (x.id === modificationId ? r.data : x)));
      }
      annuler();
    } finally { setEnvoi(false); }
  }

  async function toggleActif(item: ZoneLivraison) {
    const r = await api.patch<{ data: ZoneLivraison }>(`/zones-livraison/${item.id}/actif`, {});
    setItems((prev) => prev.map((x) => (x.id === item.id ? r.data : x)));
  }

  const valide = nom.trim() && frais !== '' && !isNaN(parseFloat(frais));

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">
          Zones géographiques pour la livraison à domicile, avec tarif par zone.
        </p>
        <button
          onClick={ouvrerAjout}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce transition-colors"
        >
          <Plus size={13} />
          Ajouter
        </button>
      </div>

      {(ajout || modificationId) && (
        <FormZone
          nom={nom} setNom={setNom}
          description={description} setDescription={setDescription}
          frais={frais} setFrais={setFrais}
          titre={ajout ? 'Nouvelle zone' : 'Modifier'}
          valide={!!valide} envoi={envoi}
          onSoumettre={soumettre} onAnnuler={annuler}
        />
      )}

      {chargement ? (
        <p className="text-sm text-gray-400 py-4 text-center">Chargement…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-gray-400 py-8 text-center">Aucune zone de livraison configurée.</p>
      ) : (
        <ListeItems
          items={items.map((item) => ({
            id: item.id,
            titre: item.nom,
            sousTitre: item.description || 'Pas de description',
            valeur: `${item.frais} $`,
            actif: item.actif,
          }))}
          onModifier={(id) => { const i = items.find((x) => x.id === id); if (i) ouvrerModif(i); }}
          onToggle={(id) => { const i = items.find((x) => x.id === id); if (i) toggleActif(i); }}
        />
      )}
    </div>
  );
}

// ─── Composants partagés ──────────────────────────────────────────────────────

interface ItemListe { id: string; titre: string; sousTitre: string; valeur: string; actif: boolean; }

function ListeItems({ items, onModifier, onToggle }: {
  items: ItemListe[];
  onModifier: (id: string) => void;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden">
      {items.map((item) => (
        <div key={item.id} className={`flex items-center justify-between px-4 py-3 ${item.actif ? 'bg-white' : 'bg-gray-50'}`}>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className={`text-sm font-medium ${item.actif ? 'text-gray-900' : 'text-gray-400'}`}>
                {item.titre}
              </span>
              {!item.actif && (
                <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">inactif</span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {item.sousTitre}
              {' · '}<span className="font-medium">{item.valeur}</span>
            </p>
          </div>
          <div className="flex items-center gap-1 ml-4">
            <button
              onClick={() => onModifier(item.id)}
              className="p-1.5 text-gray-400 hover:text-gray-700 rounded transition-colors"
              title="Modifier"
            >
              <Pencil size={14} />
            </button>
            <button
              onClick={() => onToggle(item.id)}
              className={`p-1.5 rounded transition-colors ${
                item.actif ? 'text-gray-400 hover:text-red-500' : 'text-gray-400 hover:text-green-600'
              }`}
              title={item.actif ? 'Désactiver' : 'Réactiver'}
            >
              {item.actif ? <Ban size={14} /> : <Check size={14} />}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function LigneDetail({ label, valeur, mono = false }: { label: string; valeur: string; mono?: boolean }) {
  return (
    <div className="flex gap-4">
      <dt className="text-sm text-gray-400 w-40 flex-shrink-0">{label}</dt>
      <dd className={`text-sm text-gray-900 ${mono ? 'font-mono' : ''}`}>{valeur}</dd>
    </div>
  );
}

// ─── Formulaires ─────────────────────────────────────────────────────────────

interface FormPRProps {
  nom: string; setNom: (v: string) => void;
  adresse: string; setAdresse: (v: string) => void;
  ville: string; setVille: (v: string) => void;
  frais: string; setFrais: (v: string) => void;
  titre: string; valide: boolean; envoi: boolean;
  onSoumettre: () => void; onAnnuler: () => void;
}

function FormPointRelais({ nom, setNom, adresse, setAdresse, ville, setVille, frais, setFrais, titre, valide, envoi, onSoumettre, onAnnuler }: FormPRProps) {
  return (
    <div className="p-4 border border-gray-200 rounded-lg bg-gray-50 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-900">{titre}</span>
        <button onClick={onAnnuler} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={15} /></button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="block text-xs text-gray-500 mb-1">Nom *</label>
          <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex : Dépôt Sendwe"
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Adresse</label>
          <input type="text" value={adresse} onChange={(e) => setAdresse(e.target.value)} placeholder="Ex : Av. Sendwe N°12"
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Ville</label>
          <input type="text" value={ville} onChange={(e) => setVille(e.target.value)} placeholder="Ex : Lubumbashi"
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Frais ($) *</label>
          <input type="number" min="0" step="0.5" value={frais} onChange={(e) => setFrais(e.target.value)} placeholder="0"
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white" />
        </div>
      </div>
      <BoutonsForm valide={valide} envoi={envoi} onSoumettre={onSoumettre} onAnnuler={onAnnuler} />
    </div>
  );
}

interface FormZoneProps {
  nom: string; setNom: (v: string) => void;
  description: string; setDescription: (v: string) => void;
  frais: string; setFrais: (v: string) => void;
  titre: string; valide: boolean; envoi: boolean;
  onSoumettre: () => void; onAnnuler: () => void;
}

function FormZone({ nom, setNom, description, setDescription, frais, setFrais, titre, valide, envoi, onSoumettre, onAnnuler }: FormZoneProps) {
  return (
    <div className="p-4 border border-gray-200 rounded-lg bg-gray-50 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-900">{titre}</span>
        <button onClick={onAnnuler} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={15} /></button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Nom de la zone *</label>
          <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex : Zone Centre"
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Frais ($) *</label>
          <input type="number" min="0" step="0.5" value={frais} onChange={(e) => setFrais(e.target.value)} placeholder="0"
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white" />
        </div>
        <div className="col-span-2">
          <label className="block text-xs text-gray-500 mb-1">Description</label>
          <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex : Katuba, Kenya, Bel Air…"
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primaire bg-white" />
        </div>
      </div>
      <BoutonsForm valide={valide} envoi={envoi} onSoumettre={onSoumettre} onAnnuler={onAnnuler} />
    </div>
  );
}

function BoutonsForm({ valide, envoi, onSoumettre, onAnnuler }: { valide: boolean; envoi: boolean; onSoumettre: () => void; onAnnuler: () => void }) {
  return (
    <div className="flex justify-end gap-2 pt-1">
      <button onClick={onAnnuler} className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 transition-colors">
        Annuler
      </button>
      <button
        onClick={onSoumettre}
        disabled={!valide || envoi}
        className="px-4 py-1.5 text-xs font-medium text-white bg-primaire rounded-md hover:bg-primaire-fonce disabled:opacity-50 transition-colors"
      >
        {envoi ? 'Enregistrement…' : 'Enregistrer'}
      </button>
    </div>
  );
}
