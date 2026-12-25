import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../shared/currency.ts';
import { t } from '../shared/i18n.ts';

export const AboutPage: React.FC = () => {
  const { language, navigate } = useStore();

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-8 py-14 space-y-14">
      <section className="space-y-5">
        <p className="font-mono text-xs tracking-[0.18em] text-[#555961]">
          NEXORA · TECHNOLOGY, BEYOND TOMORROW
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#101114]">
          {t(language, 'aboutTitle')}
        </h1>
        <p className="text-base text-[#555961] leading-relaxed max-w-2xl">
          NEXORA is a single-vendor premium electronics house built for Uzbekistan and
          international clients. Rather than aggregating unverified third-party listings,
          NEXORA directly curates, authenticates, warrants, and delivers every device in our
          catalog.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            num: '01',
            title: 'Single-Vendor Integrity',
            body: 'Every smartphone, workstation, lens, and acoustic instrument ships directly from NEXORA climate-controlled inventory with serial verification.',
          },
          {
            num: '02',
            title: 'Hybrid Logistics Network',
            body: 'Same-day NEXORA Own Express across Tashkent paired with insured national partners across all regions of Uzbekistan and DHL Express globally.',
          },
          {
            num: '03',
            title: 'Direct Hardware Care',
            body: 'Every purchase includes 12 to 24 months official NEXORA warranty and post-purchase engineering assistance.',
          },
        ].map((item) => (
          <div
            key={item.num}
            className="p-7 bg-white rounded-2xl border border-[#101114]/8 space-y-3"
          >
            <p className="font-mono text-xs text-[#555961]">{item.num}</p>
            <h2 className="font-display text-lg font-semibold text-[#101114]">
              {item.title}
            </h2>
            <p className="text-sm text-[#555961] leading-relaxed">{item.body}</p>
          </div>
        ))}
      </section>

      <div className="p-8 sm:p-10 rounded-3xl bg-[#101114] text-[#F5F5F2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold">Explore the 2026 Collection</h2>
          <p className="text-sm text-[#B9C0CA]">
            11 hardware categories verified to NEXORA standards.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/store')}
          className="h-11 px-6 rounded-xl bg-[#F5F5F2] text-[#101114] text-xs font-semibold cursor-pointer shrink-0"
        >
          {t(language, 'heroCtaPrimary')}
        </button>
      </div>
    </div>
  );
};

export const ContactSupportPage: React.FC<{ mode: 'contact' | 'support' }> = ({
  mode,
}) => {
  const { language, user } = useStore();
  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [topic, setTopic] = useState(
    mode === 'support' ? 'Warranty & Technical Support' : 'General & Corporate Sales'
  );
  const [orderRef, setOrderRef] = useState('');
  const [message, setMessage] = useState('');
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, topic, orderRef, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit inquiry');
      setTicketId(data.ticket.id);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div className="space-y-2">
          <p className="font-mono text-xs text-[#555961]">NEXORA CONCIERGE</p>
          <h1 className="font-display text-3xl font-bold text-[#101114]">
            {mode === 'support'
              ? t(language, 'supportTitle')
              : t(language, 'contactTitle')}
          </h1>
          <p className="text-sm text-[#555961] leading-relaxed">
            Direct specialist assistance for product selection, IMEI verification, warranty
            service, and corporate procurement.
          </p>
        </div>

        <div className="space-y-4 text-sm text-[#101114]">
          <div className="p-5 bg-white rounded-2xl border border-[#101114]/8 flex items-start gap-3.5">
            <MapPin className="w-4 h-4 mt-0.5 text-[#555961] shrink-0" />
            <div>
              <p className="font-semibold">Tashkent Flagship Showroom</p>
              <p className="text-xs text-[#555961] mt-0.5">
                Amir Temur Avenue 107B, Yunusabad District, Tashkent 100084, Uzbekistan
              </p>
            </div>
          </div>
          <div className="p-5 bg-white rounded-2xl border border-[#101114]/8 flex items-start gap-3.5">
            <Phone className="w-4 h-4 mt-0.5 text-[#555961] shrink-0" />
            <div>
              <p className="font-semibold">Concierge Line</p>
              <p className="text-xs font-mono text-[#555961] mt-0.5">
                +998 71 200 00 90 · Daily 09:00–22:00 (UZT)
              </p>
            </div>
          </div>
          <div className="p-5 bg-white rounded-2xl border border-[#101114]/8 flex items-start gap-3.5">
            <Mail className="w-4 h-4 mt-0.5 text-[#555961] shrink-0" />
            <div>
              <p className="font-semibold">Direct Email</p>
              <p className="text-xs font-mono text-[#555961] mt-0.5">
                support@nexora.uz · enterprise@nexora.uz
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 bg-white rounded-3xl border border-[#101114]/8 p-7 sm:p-9">
        {ticketId ? (
          <div className="py-10 text-center space-y-4">
            <p className="font-mono text-xs text-[#555961]">TICKET LOGGED</p>
            <h2 className="font-display text-2xl font-bold text-[#101114]">
              Reference {ticketId}
            </h2>
            <p className="text-sm text-[#555961]">
              A NEXORA hardware specialist has received your request and will respond via
              email or phone.
            </p>
            <button
              type="button"
              onClick={() => setTicketId(null)}
              className="h-10 px-6 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  {t(language, 'fullName')}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  {t(language, 'emailLabel')}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  {t(language, 'phoneLabel')}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  Order Number (optional)
                </label>
                <input
                  type="text"
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value)}
                  placeholder="NXR-2026-..."
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#555961] block">Topic</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
              >
                <option value="Warranty & Technical Support">Warranty & Technical Support</option>
                <option value="Order & Delivery Inquiry">Order & Delivery Inquiry</option>
                <option value="Returns & Exchange">Returns & Exchange</option>
                <option value="General & Corporate Sales">General & Corporate Sales</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#555961] block">Message</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
              />
            </div>

            {error && <p className="text-xs text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-12 rounded-xl bg-[#101114] text-[#F5F5F2] text-sm font-semibold hover:bg-[#23262E] transition-colors cursor-pointer"
            >
              {busy ? 'Submitting...' : 'Submit Inquiry'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const { language } = useStore();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = [
    {
      q: 'Are all NEXORA smartphones officially registered with UZIMEI?',
      a: 'Yes. Every cellular device sold directly by NEXORA passes serial inspection and includes official UZIMEI compliance documentation for Uzbekistan.',
    },
    {
      q: 'How does NEXORA Hybrid Delivery work?',
      a: 'Orders within Tashkent City and Tashkent Region are delivered by NEXORA Own Express couriers (2–4 hours same day in Tashkent). Regional Uzbekistan orders ship via insured BTS/Fargo express, and international destinations ship via DHL Express.',
    },
    {
      q: 'Which payment methods are supported and how is card security handled?',
      a: 'NEXORA supports Uzcard, Humo, Payme, Click, Visa, and Mastercard via hosted merchant gateways. Card numbers are never stored on NEXORA servers. While merchant keys are unconfigured, checkout runs transparently in Sandbox mode.',
    },
    {
      q: 'What is the warranty and return policy?',
      a: 'All hardware carries 12 to 24 months direct NEXORA warranty. Unopened devices may be returned within 14 calendar days, and any hardware defect is eligible for immediate diagnostics or replacement.',
    },
    {
      q: 'How are UZS, USD, and EUR prices calculated?',
      a: 'Canonical catalog prices are anchored to USD and converted using Central Bank of Uzbekistan reference rates managed in the NEXORA Admin Dashboard so prices stay transparent across currencies.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-14 space-y-8">
      <div className="space-y-2">
        <p className="font-mono text-xs text-[#555961]">KNOWLEDGE BASE</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#101114]">
          {t(language, 'faqTitle')}
        </h1>
      </div>

      <div className="divide-y divide-[#101114]/10 bg-white rounded-3xl border border-[#101114]/8 px-6 sm:px-8">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="py-5">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="font-display text-base font-semibold text-[#101114]">
                  {item.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#555961] shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <p className="pt-3 text-sm text-[#555961] leading-relaxed">{item.a}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const DeliveryReturnsPage: React.FC = () => {
  const { deliveryZones, language, currency, exchangeRates } = useStore();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-14 space-y-10">
      <div className="space-y-2">
        <p className="font-mono text-xs text-[#555961]">LOGISTICS & RETURNS</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#101114]">
          {t(language, 'deliveryPageTitle')}
        </h1>
        <p className="text-sm text-[#555961]">
          Hybrid logistics combining NEXORA Own Express fleet with certified regional and
          international carriers.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-[#101114]/8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F5F2] border-b border-[#101114]/10 text-xs text-[#555961]">
              <tr>
                <th className="py-3.5 px-5 font-medium">Zone</th>
                <th className="py-3.5 px-5 font-medium">Carrier</th>
                <th className="py-3.5 px-5 font-medium">Transit Time</th>
                <th className="py-3.5 px-5 font-medium text-right">Fee</th>
                <th className="py-3.5 px-5 font-medium text-right">Complimentary Over</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#101114]/8">
              {deliveryZones.map((zone) => (
                <tr key={zone.id}>
                  <td className="py-4 px-5 font-medium text-[#101114]">
                    {zone.name[language]}
                  </td>
                  <td className="py-4 px-5 text-xs text-[#555961]">{zone.carrierName}</td>
                  <td className="py-4 px-5 text-xs text-[#101114]">
                    {zone.estimatedDays[language]}
                  </td>
                  <td className="py-4 px-5 font-mono text-xs text-right tabular-nums">
                    {formatMoney(zone.feeUsd, currency, exchangeRates)}
                  </td>
                  <td className="py-4 px-5 font-mono text-xs text-right tabular-nums">
                    {formatMoney(zone.freeThresholdUsd, currency, exchangeRates)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-[#101114]/8 p-8 space-y-4">
        <h2 className="font-display text-xl font-bold text-[#101114]">
          14-Day Returns & Warranty Protection
        </h2>
        <p className="text-sm text-[#555961] leading-relaxed">
          Unopened products in original sealed packaging may be returned within 14 days for
          a full refund. If a device exhibits any factory defect during the warranty window,
          NEXORA covers diagnostics, authorized repair, or direct replacement.
        </p>
      </div>
    </div>
  );
};

export const LegalPage: React.FC<{ type: 'privacy' | 'terms' }> = ({ type }) => {
  const { language } = useStore();
  const isPrivacy = type === 'privacy';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-14 space-y-8">
      <div className="space-y-2">
        <p className="font-mono text-xs text-[#555961]">NEXORA LEGAL · UPDATED 2026</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#101114]">
          {isPrivacy ? t(language, 'privacyTitle') : t(language, 'termsTitle')}
        </h1>
      </div>

      <div className="bg-white rounded-3xl border border-[#101114]/8 p-8 sm:p-10 space-y-6 text-sm text-[#555961] leading-relaxed">
        {isPrivacy ? (
          <>
            <section className="space-y-2">
              <h2 className="font-display text-base font-semibold text-[#101114]">
                1. Data We Collect
              </h2>
              <p>
                NEXORA collects only the information necessary to authenticate your account,
                fulfill deliveries, and honor hardware warranties: full name, email address,
                phone number, delivery address, and order history.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-base font-semibold text-[#101114]">
                2. Zero Card Storage Policy
              </h2>
              <p>
                NEXORA never collects, logs, or stores bank card numbers, CVV codes, or PIN
                credentials. All live transactions via Uzcard, Humo, Payme, Click, Visa, and
                Mastercard execute exclusively on PCI-DSS certified payment provider hosts.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-base font-semibold text-[#101114]">
                3. Account Security
              </h2>
              <p>
                Passwords are salted and hashed server-side using cryptographic scrypt
                derivation. Session credentials are cryptographically signed and never written
                to browser local storage.
              </p>
            </section>
          </>
        ) : (
          <>
            <section className="space-y-2">
              <h2 className="font-display text-base font-semibold text-[#101114]">
                1. Single-Vendor Commerce
              </h2>
              <p>
                All devices displayed on NEXORA are sold directly by NEXORA. Orders may only
                be placed by registered account holders to safeguard warranty attribution and
                delivery verification.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-base font-semibold text-[#101114]">
                2. Pricing & Currency Conversion
              </h2>
              <p>
                Catalog prices are maintained in canonical USD and displayed in UZS, USD, or
                EUR using published exchange rates. Final order totals are validated
                server-side at checkout.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-base font-semibold text-[#101114]">
                3. Sandbox Payment Disclosure
              </h2>
              <p>
                When merchant provider keys are not active on the server, checkout operates
                in Sandbox mode and records orders as pending test references without
                charging any bank account.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
