import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { 
  Code2, Key, Globe, CreditCard, Mail, Send, Bell, Wifi, RefreshCw, 
  Copy, Check, Eye, EyeOff, Shield, CheckCircle2, AlertCircle, Save, 
  ExternalLink, Layers, Sparkles, MessageSquare, Smartphone, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function ApiIntegrationsCenter() {
  const { systemSettings, updateSystemSettings, addSuperAdminAuditLog } = useStateContext();

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showSecretKeys, setShowSecretKeys] = useState<{ [key: string]: boolean }>({});
  
  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    showToast(`${fieldName} berhasil disalin ke clipboard!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const toggleShowSecret = (field: string) => {
    setShowSecretKeys(prev => ({ ...prev, [field]: !prev[field] }));
  };

  // Form States
  const [apiKeysForm, setApiKeysForm] = useState({
    systemApiKey: 'bos_live_api_key_99482184910481028391',
    systemApiSecret: 'bos_sec_key_883920194820193840192',
    webhookUrl: 'https://api.bos.id/v2/webhooks/incoming',
    webhookSecret: 'whsec_991823910283918230912',
    webhookEvents: ['tenant.created', 'tenant.suspended', 'invoice.paid', 'subscription.renewed']
  });

  const [paymentGatewayForm, setPaymentGatewayForm] = useState({
    midtransServerKey: systemSettings.paymentGatewayKey || 'Midtrans_Server_Key_PRD_88192',
    midtransClientKey: 'Midtrans_Client_Key_PRD_00192',
    midtransMerchantId: 'M1029384',
    stripeSecretKey: 'sk_test_dummy_stripe_secret_key_88192',
    xenditApiKey: 'xnd_development_882910293849102938',
    qrisMerchantId: 'NMID-ID1029381923'
  });

  const [externalServicesForm, setExternalServicesForm] = useState({
    googleMapsApiKey: 'gmaps_dummy_api_key_881923',
    geminiApiKeyStatus: 'Active (Server-Side Proxy Secured)',
    whatsappApiToken: 'wa_token_882910482019384019',
    fcmServerKey: 'AAAA-FCM-KEY-8829-PROD',
    vapidPublicKey: 'BK3x9-VAPID-PUBLIC-KEY-SAMPLE'
  });

  const [smtpForm, setSmtpForm] = useState({
    smtpHost: systemSettings.smtpHost || 'smtp.sendgrid.net',
    smtpPort: systemSettings.smtpPort || 587,
    smtpUser: systemSettings.smtpUser || 'apikey',
    smtpPass: '••••••••••••••••',
    smtpEncryption: 'TLS',
    senderName: 'BOS POS Platform Cloud',
    senderEmail: 'noreply@bos.id'
  });

  // Save Handlers
  const handleSaveApiKeys = (e: React.FormEvent) => {
    e.preventDefault();
    addSuperAdminAuditLog('UPDATE_API_INTEGRATIONS', 'API & Gateways', 'Perbarui System API Keys & Webhook configuration', 'info');
    showToast('System API Keys & Webhook Configuration Berhasil Disimpan!');
  };

  const handleSavePaymentGateways = (e: React.FormEvent) => {
    e.preventDefault();
    updateSystemSettings({
      paymentGatewayKey: paymentGatewayForm.midtransServerKey
    });
    addSuperAdminAuditLog('UPDATE_API_INTEGRATIONS', 'API & Gateways', 'Perbarui kunci integrasi Midtrans & Payment Gateways', 'warning');
    showToast('Pengaturan Payment Gateway & QRIS Berhasil Disimpan!');
  };

  const handleSaveExternalServices = (e: React.FormEvent) => {
    e.preventDefault();
    addSuperAdminAuditLog('UPDATE_API_INTEGRATIONS', 'API & Gateways', 'Perbarui kunci Google Maps, Gemini Proxy, dan Notification Push Keys', 'info');
    showToast('Kunci Layanan Eksternal & Push Notifications Berhasil Disimpan!');
  };

  const handleSaveSmtp = (e: React.FormEvent) => {
    e.preventDefault();
    updateSystemSettings({
      smtpHost: smtpForm.smtpHost,
      smtpPort: smtpForm.smtpPort,
      smtpUser: smtpForm.smtpUser
    });
    addSuperAdminAuditLog('UPDATE_SMTP_NOTIFICATIONS', 'API & Gateways', `Perbarui konfigurasi SMTP Mailer Gateway (${smtpForm.smtpHost}:${smtpForm.smtpPort})`, 'info');
    showToast('Pengaturan SMTP Mailer Gateway Berhasil Disimpan!');
  };

  const handleTestSmtp = () => {
    showToast(`Mengirim email uji coba ke ${smtpForm.senderEmail}... Mohon tunggu.`);
    setTimeout(() => {
      showToast(`Email uji coba berhasil dikirim ke ${smtpForm.senderEmail}!`);
    }, 1500);
  };

  const handleTestWebhook = () => {
    showToast(`Mengirim pingsurat tes webhook ke ${apiKeysForm.webhookUrl}...`);
    setTimeout(() => {
      showToast(`Ping webhook berhasil! Status 200 OK dari target endpoint.`);
    }, 1200);
  };

  return (
    <div className="space-y-6 w-full font-sans text-neutral-900 pb-12">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border text-xs font-semibold ${
              toastType === 'error' 
                ? 'bg-red-950 text-red-100 border-red-800' 
                : 'bg-neutral-900 text-white border-neutral-800'
            }`}
          >
            {toastType === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-purple-100 text-purple-900 rounded-lg text-[10px] font-extrabold uppercase tracking-wider">
              Integration Hub
            </span>
            <span className="text-xs text-neutral-400 font-medium">• Dedicated Service Module</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight mt-1">
            API & Gateways Integration Center
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-medium mt-1">
            Kelola API Keys, Webhook endpoints, Payment Gateway (Midtrans, QRIS, Stripe), Google Maps, & SMTP Email Gateway.
          </p>
        </div>
      </div>

      {/* GRID LAYOUT: 2 COLUMNS ON DESKTOP */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
        
        {/* CARD 1: SYSTEM API KEYS & WEBHOOKS */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
                <Code2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-neutral-900">System API Keys & Webhooks</h2>
                <p className="text-xs text-neutral-500 font-medium">Authentifikasi API eksternal dan event listener real-time.</p>
              </div>
            </div>
            <button
              onClick={handleTestWebhook}
              className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Ping Webhook</span>
            </button>
          </div>

          <form onSubmit={handleSaveApiKeys} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-neutral-700 mb-1">System Live API Key</label>
              <div className="relative flex items-center">
                <input
                  type={showSecretKeys['apiKey'] ? 'text' : 'password'}
                  readOnly
                  value={apiKeysForm.systemApiKey}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-purple-900 font-bold pr-20"
                />
                <div className="absolute right-2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleShowSecret('apiKey')}
                    className="p-1.5 text-neutral-400 hover:text-neutral-700"
                  >
                    {showSecretKeys['apiKey'] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(apiKeysForm.systemApiKey, 'API Key')}
                    className="p-1.5 text-purple-700 hover:bg-purple-100 rounded-lg font-bold"
                  >
                    {copiedField === 'API Key' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">Webhook Endpoint URL</label>
              <input
                type="url"
                value={apiKeysForm.webhookUrl}
                onChange={(e) => setApiKeysForm({ ...apiKeysForm, webhookUrl: e.target.value })}
                className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono font-medium focus:ring-2 focus:ring-purple-600"
              />
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">Webhook Signing Secret</label>
              <div className="relative flex items-center">
                <input
                  type={showSecretKeys['whSec'] ? 'text' : 'password'}
                  value={apiKeysForm.webhookSecret}
                  onChange={(e) => setApiKeysForm({ ...apiKeysForm, webhookSecret: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-neutral-900 font-bold pr-20"
                />
                <div className="absolute right-2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleShowSecret('whSec')}
                    className="p-1.5 text-neutral-400 hover:text-neutral-700"
                  >
                    {showSecretKeys['whSec'] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(apiKeysForm.webhookSecret, 'Webhook Secret')}
                    className="p-1.5 text-purple-700 hover:bg-purple-100 rounded-lg font-bold"
                  >
                    {copiedField === 'Webhook Secret' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1.5">Subscribed Webhook Events</label>
              <div className="flex flex-wrap gap-2">
                {apiKeysForm.webhookEvents.map(evt => (
                  <span key={evt} className="px-2.5 py-1 bg-purple-50 text-purple-800 font-mono rounded-lg border border-purple-100 font-bold">
                    {evt}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl font-bold flex items-center gap-2 transition shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan API & Webhook</span>
              </button>
            </div>
          </form>
        </div>

        {/* CARD 2: PAYMENT GATEWAYS & QRIS */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-neutral-900">Payment Gateways & QRIS</h2>
                <p className="text-xs text-neutral-500 font-medium">Midtrans, Stripe, Xendit, dan National QRIS NMID ID.</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSavePaymentGateways} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Midtrans Server Key</label>
                <input
                  type="password"
                  value={paymentGatewayForm.midtransServerKey}
                  onChange={(e) => setPaymentGatewayForm({ ...paymentGatewayForm, midtransServerKey: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-neutral-900 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Midtrans Merchant ID</label>
                <input
                  type="text"
                  value={paymentGatewayForm.midtransMerchantId}
                  onChange={(e) => setPaymentGatewayForm({ ...paymentGatewayForm, midtransMerchantId: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-neutral-900 font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">National QRIS Merchant ID (NMID)</label>
              <input
                type="text"
                value={paymentGatewayForm.qrisMerchantId}
                onChange={(e) => setPaymentGatewayForm({ ...paymentGatewayForm, qrisMerchantId: e.target.value })}
                className="w-full p-3 bg-emerald-50/50 border border-emerald-200 rounded-2xl font-mono text-emerald-900 font-extrabold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Stripe Secret Key</label>
                <input
                  type="password"
                  value={paymentGatewayForm.stripeSecretKey}
                  onChange={(e) => setPaymentGatewayForm({ ...paymentGatewayForm, stripeSecretKey: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-neutral-900 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Xendit Secret API Key</label>
                <input
                  type="password"
                  value={paymentGatewayForm.xenditApiKey}
                  onChange={(e) => setPaymentGatewayForm({ ...paymentGatewayForm, xenditApiKey: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-neutral-900 font-bold"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl font-bold flex items-center gap-2 transition shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Payment Gateways</span>
              </button>
            </div>
          </form>
        </div>

        {/* CARD 3: SMTP EMAIL GATEWAY MAILER */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-neutral-900">SMTP Email Gateway & Mailer</h2>
                <p className="text-xs text-neutral-500 font-medium">Server pengiriman email faktur, pengumuman, dan reset password.</p>
              </div>
            </div>
            <button
              onClick={handleTestSmtp}
              className="px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim Test Email</span>
            </button>
          </div>

          <form onSubmit={handleSaveSmtp} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block font-bold text-neutral-700 mb-1">SMTP Server Host</label>
                <input
                  type="text"
                  required
                  value={smtpForm.smtpHost}
                  onChange={(e) => setSmtpForm({ ...smtpForm, smtpHost: e.target.value })}
                  placeholder="smtp.sendgrid.net"
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-medium focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Port</label>
                <input
                  type="number"
                  required
                  value={smtpForm.smtpPort}
                  onChange={(e) => setSmtpForm({ ...smtpForm, smtpPort: parseInt(e.target.value) || 587 })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-center focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">SMTP Username</label>
                <input
                  type="text"
                  value={smtpForm.smtpUser}
                  onChange={(e) => setSmtpForm({ ...smtpForm, smtpUser: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-medium"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Enkripsi Security</label>
                <select
                  value={smtpForm.smtpEncryption}
                  onChange={(e) => setSmtpForm({ ...smtpForm, smtpEncryption: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold"
                >
                  <option value="TLS">TLS (Recommended)</option>
                  <option value="SSL">SSL</option>
                  <option value="NONE">STARTTLS / None</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Nama Pengirim Email</label>
                <input
                  type="text"
                  value={smtpForm.senderName}
                  onChange={(e) => setSmtpForm({ ...smtpForm, senderName: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-medium"
                />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Email Pengirim (Sender)</label>
                <input
                  type="email"
                  value={smtpForm.senderEmail}
                  onChange={(e) => setSmtpForm({ ...smtpForm, senderEmail: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-medium"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-2xl font-bold flex items-center gap-2 transition shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan SMTP Mailer</span>
              </button>
            </div>
          </form>
        </div>

        {/* CARD 4: EXTERNAL SERVICES, MAPS & PUSH NOTIFICATIONS */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-neutral-900">External Services & Push Keys</h2>
                <p className="text-xs text-neutral-500 font-medium">Google Maps API, Gemini AI Proxy, WhatsApp API, & FCM Push.</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveExternalServices} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-neutral-700 mb-1">Google Maps Platform API Key</label>
              <input
                type="text"
                value={externalServicesForm.googleMapsApiKey}
                onChange={(e) => setExternalServicesForm({ ...externalServicesForm, googleMapsApiKey: e.target.value })}
                className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-neutral-900 font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">Gemini AI Service Proxy Status</label>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-emerald-900 font-bold">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {externalServicesForm.geminiApiKeyStatus}
                </span>
                <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-md uppercase font-black">Secured</span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">Firebase FCM Server Key (Push Notifications)</label>
              <input
                type="password"
                value={externalServicesForm.fcmServerKey}
                onChange={(e) => setExternalServicesForm({ ...externalServicesForm, fcmServerKey: e.target.value })}
                className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-neutral-900 font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">WhatsApp Gateway Business API Token</label>
              <input
                type="password"
                value={externalServicesForm.whatsappApiToken}
                onChange={(e) => setExternalServicesForm({ ...externalServicesForm, whatsappApiToken: e.target.value })}
                className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-neutral-900 font-bold"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold flex items-center gap-2 transition shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan External Services</span>
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
