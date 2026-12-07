const ANNOUNCEMENTS = [
  { date: "13 de jul. de 2026", title: "Announcing the Employee Service AI Agents (EAP)" },
  { date: "13 de jul. de 2026", title: "Announcing new ringtones for Voice" },
  { date: "07 de jul. de 2026", title: "Announcing the AI agent activity real-time monitoring dashboard EAP" },
  { date: "08 de jul. de 2026", title: "Announcing Dropbox as an external content source for use across knowledge experiences" },
  { date: "08 de jul. de 2026", title: "Announcing multiple tiered root causes in Zendesk QA" },
];

export default function AdminHomePage() {
  return (
    <div className="mx-auto max-w-4xl px-10 py-10">
      <h1 className="text-3xl text-zdgray-900">Central de administração</h1>
      <p className="mt-1 text-zdgray-600">
        O lugar das configurações de gerenciamento de sua conta, equipe e muito mais.
      </p>

      <h2 className="mb-3 mt-8 text-lg font-semibold text-blue-600 hover:underline">
        <a href="#">Atualizações do Zendesk</a>
      </h2>
      <div className="rounded border border-zdgray-200">
        <div className="border-b border-zdgray-200 px-4 pt-3 text-sm font-semibold text-blue-600">
          Anúncios
        </div>
        <ul className="divide-y divide-zdgray-100">
          {ANNOUNCEMENTS.map((a) => (
            <li key={a.title} className="flex gap-4 px-4 py-2.5 text-sm">
              <span className="w-28 flex-shrink-0 text-zdgray-500">{a.date}</span>
              <a href="#" className="text-blue-600 hover:underline">
                {a.title}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
