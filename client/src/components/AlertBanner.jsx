import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export default function AlertBanner({ type = 'info', message }) {
  if (!message) return null;

  const Icon = type === 'error' ? AlertCircle : type === 'success' ? CheckCircle2 : Info;

  return (
    <div
      className={`alert alert-${type}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      <Icon size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
      <span>{message}</span>
    </div>
  );
}
