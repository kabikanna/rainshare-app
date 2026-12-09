export default function Info() {
  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900">
      <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-8">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[['18', 'Stations'], ['360', 'Umbrellas'], ['36', 'Dryers']].map(([n, l]) => (
            <div key={l} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 text-center">
              <p className="font-display font-bold text-2xl text-blue-600 dark:text-blue-400">{n}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{l}</p>
            </div>
          ))}
        </div>

        {/* Pricing */}
        <Section label="Pricing" title="Simple, fair pricing">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: '1st hour', value: 'Free', color: 'text-emerald-600 dark:text-emerald-400', icon: '🎁' },
              { label: 'After that', value: '₹5/hr', color: 'text-blue-600 dark:text-blue-400', icon: '⏱' },
              { label: 'After 48h', value: '₹10/day', color: 'text-amber-600 dark:text-amber-400', icon: '⚠️' },
            ].map(({ label, value, color, icon }) => (
              <div key={label} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col gap-2">
                <span className="text-xl">{icon}</span>
                <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500">{label}</p>
                  <p className={`font-display font-bold text-lg ${color}`}>{value}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Dryers */}
        <Section label="Station Feature" title="Built-in dryers at every station">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 flex gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/40 flex items-center justify-center text-2xl shrink-0">🌬️</div>
            <div>
              <p className="font-display font-semibold text-slate-800 dark:text-slate-100 mb-1">2 dryers per station</p>
              <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">Each station has two built-in umbrella dryers beside the rack. Place your wet umbrella in the dryer slot — it dries in about <span className="text-slate-800 dark:text-slate-100 font-semibold">20 seconds</span>. Then slot it back in normally. Keeps the rack dry and umbrellas ready for the next person.</p>
            </div>
          </div>
        </Section>

        {/* Service Ecosystem */}
        <Section label="Service Ecosystem" title="Four roles, one seamless network">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                icon: '👤',
                title: 'Users',
                desc: 'Anyone caught in unexpected rain. Borrow with a quick QR scan, use it as long as you need, return it to any station.',
                tags: ['QR borrow', 'Flexible returns', 'Deposit model'],
                iconBg: 'bg-purple-50 dark:bg-purple-900/40',
              },
              {
                icon: '🔧',
                title: 'Maintenance Staff',
                desc: 'Field teams who inspect returned umbrellas for damage, redistribute stock between stations, and repair or retire units.',
                tags: ['Condition scanning', 'Route optimization', 'Repair tracking'],
                iconBg: 'bg-orange-50 dark:bg-orange-900/40',
              },
              {
                icon: '🏭',
                title: 'Umbrella Suppliers',
                desc: 'Manufacturers who supply durable, standardized umbrellas to the network, ensuring consistent stock across all zones.',
                tags: ['Standardized design', 'Bulk restocking', 'QR pre-tagging'],
                iconBg: 'bg-blue-50 dark:bg-blue-900/40',
              },
            ].map(({ icon, title, desc, tags, iconBg }) => (
              <div key={title} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 flex flex-col gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${iconBg}`}>{icon}</div>
                <div>
                  <p className="font-display font-bold text-slate-800 dark:text-slate-100 mb-1">{title}</p>
                  <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{desc}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map(t => (
                    <span key={t} className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-full">{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Operational Model */}
        <Section label="Operational Model" title="Built to handle the hard parts">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
            {[
              {
                icon: '🔒',
                title: 'Lost umbrellas',
                desc: "A refundable deposit is held at borrow time. If the umbrella isn't returned within 48 hours, the deposit converts to a replacement fee.",
                detail: '',
              },
              {
                icon: '🛡️',
                title: 'Damage management',
                desc: 'Every return triggers a condition scan. Damaged units are flagged automatically, taken offline, and routed to the nearest repair hub.',
                detail: 'Photo log per borrow · Damage charged to responsible user · 3-tier condition grading',
              },
              {
                icon: '🔄',
                title: 'Collection & redistribution',
                desc: 'Maintenance staff follow daily optimized routes to balance stock across stations. High-demand zones are prioritized during forecast rain events.',
                detail: 'Weather-triggered alerts · 2× restock before forecast rain · Station fill target: 60–80%',
              },
            ].map(({ icon, title, desc, detail }) => (
              <div key={title} className="flex gap-4 px-4 py-4">
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-lg shrink-0 mt-0.5">{icon}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-slate-800 dark:text-slate-100 mb-1">{title}</p>
                  <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-2">{desc}</p>
                  {detail && <div className="border-l-2 border-blue-400/50 pl-3 text-xs text-slate-400 dark:text-slate-500">{detail}</div>}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <div className="pb-2" />
      </div>
    </div>
  )
}

function Section({ label, title, children }) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <span className="text-xs font-display font-bold tracking-widest uppercase text-blue-600 dark:text-blue-400">{label}</span>
        <h2 className="font-display font-bold text-xl text-slate-800 dark:text-slate-100 mt-0.5">{title}</h2>
      </div>
      {children}
    </div>
  )
}
