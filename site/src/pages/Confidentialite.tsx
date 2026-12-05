/**
 * Page « Politique de confidentialité ».
 *
 * Elle existe d'abord pour le Play Store, qui exige une page web publique
 * décrivant ce que l'application mobile fait des données. Elle couvre aussi
 * le site et le back-office, pour n'avoir qu'un seul texte à tenir à jour.
 *
 * ⚠️ Ce texte doit dire la VÉRITÉ sur ce que le code fait. Si l'application
 * se met un jour à envoyer la position au serveur, à utiliser des outils de
 * mesure d'audience ou des notifications, cette page doit changer le même
 * jour — et le formulaire « Sécurité des données » de la Play Console aussi.
 */

const DATE_MISE_A_JOUR = '23 septembre 2026';

const TELEPHONE = '+243 977 761 117';

/**
 * L'adresse à laquelle on peut demander la suppression de ses données.
 *
 * ⚠️ Elle est exigée par le Play Store : Google ouvre cette page pour vérifier
 * qu'un moyen de nous joindre y figure, et il doit être praticable depuis
 * l'étranger. Un numéro congolais seul ne suffit pas — un examinateur ne peut
 * ni appeler ni passer au bureau.
 *
 * Elle est déclarée à deux endroits de la Play Console, en « Delete data URL »
 * et en « Account deletion URL ». Si elle change ici, elle change là-bas.
 */
const EMAIL = 'glodielukose@gmail.com';

export default function Confidentialite() {
  return (
    <section className="px-5 pt-16 pb-20 sm:px-8 lg:px-16">
      <article className="mx-auto max-w-[760px]">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-accent-tint px-4 py-2 text-[13px] font-bold tracking-[0.06em] text-accent uppercase">
          <span className="inline-block h-[7px] w-[7px] rounded-full bg-accent" />
          Confidentialité
        </div>

        <h1 className="font-titre m-0 mb-3 text-[clamp(30px,4vw,44px)] leading-[1.1] font-bold tracking-[-0.015em]">
          Politique de confidentialité
        </h1>
        <p className="m-0 mb-10 text-sm text-gris">Dernière mise à jour : {DATE_MISE_A_JOUR}</p>

        <Bloc titre="Qui sommes-nous">
          <p>
            MELC Express est une entreprise de transport et de livraison établie à
            Lubumbashi (Haut-Katanga, République démocratique du Congo). Cette politique
            s&apos;applique au site melcexpress.com, au logiciel de gestion utilisé par
            notre équipe, et à l&apos;application mobile « MELC Express » destinée à nos
            livreurs.
          </p>
        </Bloc>

        <Bloc titre="L'application mobile est réservée à notre équipe">
          <p>
            L&apos;application mobile n&apos;est pas destinée au grand public : seuls les
            livreurs de MELC Express disposent d&apos;un compte, créé par l&apos;entreprise.
            Il n&apos;est pas possible de s&apos;y inscrire soi-même. Elle ne s&apos;adresse
            pas aux enfants.
          </p>
        </Bloc>

        <Bloc titre="Les données que l'application traite">
          <p>Lorsqu&apos;un livreur utilise l&apos;application, celle-ci échange avec nos serveurs :</p>
          <ul>
            <li>
              <strong>Son identité professionnelle</strong> : nom, adresse e-mail et mot de
              passe de son compte, pour se connecter.
            </li>
            <li>
              <strong>Les livraisons qui lui sont confiées</strong> : nom du client, adresse
              de livraison, colis concernés, montant éventuel à encaisser.
            </li>
            <li>
              <strong>Les preuves de remise</strong> qu&apos;il enregistre devant le client :
              le scan du colis, une photo et la signature du destinataire. Ces preuves
              sont conservées par l&apos;entreprise pour justifier la livraison en cas de
              contestation.
            </li>
            <li>
              <strong>Les messages</strong> échangés avec le bureau au sujet des livraisons.
            </li>
          </ul>
          <p>
            Ces données servent uniquement à organiser et prouver les livraisons. Elles
            ne sont ni vendues, ni transmises à des tiers à des fins commerciales.
          </p>
        </Bloc>

        <Bloc titre="La position de l'appareil">
          <p>
            L&apos;application demande l&apos;autorisation d&apos;accéder à la position de
            l&apos;appareil pour une seule raison : afficher le livreur sur la carte, à
            côté de l&apos;adresse à livrer, afin qu&apos;il se repère.
          </p>
          <p>
            <strong>Cette position n&apos;est ni transmise à nos serveurs, ni enregistrée.</strong>{' '}
            Elle n&apos;est utilisée que sur l&apos;écran du téléphone, pendant que la carte
            est ouverte. L&apos;application ne suit pas les déplacements en arrière-plan
            et ne demande pas cette autorisation. Refuser l&apos;accès à la position
            n&apos;empêche pas d&apos;utiliser l&apos;application : seul le point bleu sur la
            carte disparaît.
          </p>
        </Bloc>

        <Bloc titre="L'appareil photo">
          <p>
            L&apos;appareil photo sert à scanner le code-barres des colis et à
            photographier la marchandise remise au client. Aucune photo n&apos;est prise
            sans une action du livreur.
          </p>
        </Bloc>

        <Bloc titre="Ce que l'application ne fait pas">
          <ul>
            <li>Aucune publicité.</li>
            <li>Aucun outil de mesure d&apos;audience ni de suivi publicitaire.</li>
            <li>Aucun partage de données avec des réseaux sociaux ou des régies.</li>
            <li>Aucune lecture des contacts, des SMS ou des fichiers du téléphone.</li>
          </ul>
        </Bloc>

        <Bloc titre="Où sont stockées les données">
          <p>
            Les données sont hébergées sur un serveur loué par MELC Express en Europe,
            protégé par un chiffrement des communications (HTTPS). Sur le téléphone,
            seul le jeton de connexion est conservé, dans l&apos;espace sécurisé du
            système ; il est effacé à la déconnexion.
          </p>
        </Bloc>

        <Bloc titre="Combien de temps">
          <p>
            Les informations de livraison et les preuves de remise sont conservées tant
            qu&apos;elles peuvent servir à justifier une livraison auprès d&apos;un client,
            puis archivées avec le dossier du colis. Le compte d&apos;un livreur est
            désactivé dès qu&apos;il quitte l&apos;entreprise.
          </p>
        </Bloc>

        <Bloc titre="Vos droits et comment nous joindre">
          <p>
            Tout membre de l&apos;équipe, et tout client dont une adresse figure dans une
            livraison, peut demander à consulter, corriger ou supprimer les données qui
            le concernent. Il suffit de nous contacter :
          </p>
          <ul>
            <li>
              par e-mail à{' '}
              <a href={`mailto:${EMAIL}`} className="text-accent underline">
                {EMAIL}
              </a>{' '};
            </li>
            <li>par téléphone ou WhatsApp au {TELEPHONE} ;</li>
            <li>à notre bureau : Avenue du 30 Juin, N° 627, centre-ville de Lubumbashi.</li>
          </ul>
          <p>
            Un livreur qui souhaite la suppression de son compte peut en faire la demande
            par les mêmes moyens ; le compte est désactivé et ses informations
            personnelles retirées, à l&apos;exception des preuves de livraison déjà
            rattachées à des colis, que l&apos;entreprise doit conserver.
          </p>
        </Bloc>

        <Bloc titre="Modifications">
          <p>
            Si l&apos;application évolue et traite de nouvelles données, cette page sera
            mise à jour et la date en haut changera.
          </p>
        </Bloc>
      </article>
    </section>
  );
}

/* ── Un bloc titré, pour garder tous les paragraphes au même gabarit ──── */

function Bloc({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div className="mb-9 [&_li]:mb-1.5 [&_p]:m-0 [&_p]:mb-3 [&_p]:text-[16px] [&_p]:leading-[1.7] [&_p]:text-gris [&_ul]:mb-3 [&_ul]:pl-5 [&_ul]:text-[16px] [&_ul]:leading-[1.7] [&_ul]:text-gris">
      <h2 className="font-titre m-0 mb-3 text-[22px] font-bold tracking-[-0.01em]">{titre}</h2>
      {children}
    </div>
  );
}
