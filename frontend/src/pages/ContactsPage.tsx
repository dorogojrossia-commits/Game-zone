import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import { apiFetch } from '../lib/api';

export function ContactsPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Консультация по товару');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await apiFetch('/api/support', {
        method: 'POST',
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      setSent(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold text-white">Контакты и поддержка</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Поможем подобрать игровую периферию, ответим по гарантии и статусу заказа
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="gz-card p-5 flex items-start gap-3.5">
            <MapPin className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-white">Шоурум в Ташкенте</h3>
              <p className="text-sm text-zinc-400 mt-1">
                ул. Амира Темура, 60 (ТЦ «Малика», блок Б, магазин 14)
              </p>
            </div>
          </div>

          <div className="gz-card p-5 flex items-start gap-3.5">
            <Phone className="h-5 w-5 text-violet-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-white">Телефон / Telegram</h3>
              <p className="text-sm text-zinc-400 mt-1">+998 (90) 123-45-67</p>
              <a
                href="https://t.me/gamezone202_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-1.5 text-sm font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                @gamezone202_bot →
              </a>
            </div>
          </div>

          <div className="gz-card p-5 flex items-start gap-3.5">
            <Mail className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-white">Электронная почта</h3>
              <p className="text-sm text-zinc-400 mt-1">support@gamezone.uz</p>
            </div>
          </div>

          <div className="gz-card p-5 flex items-start gap-3.5">
            <Clock className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-white">График работы</h3>
              <p className="text-sm text-zinc-400 mt-1">Ежедневно с 10:00 до 21:00</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 gz-card p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white mb-5">
            <MessageSquare className="h-5 w-5 text-violet-400" />
            Написать в поддержку
          </h2>

          {sent ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-3">
              <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
              <h3 className="text-lg font-bold text-white">Обращение отправлено!</h3>
              <p className="text-sm text-zinc-300">
                Ваше сообщение сохранено и передано оператору в Telegram. Мы свяжемся с вами в ближайшее время.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="gz-btn-secondary mt-2"
              >
                Отправить ещё одно сообщение
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Ваше имя *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Имя"
                    className="gz-input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Телефон *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="gz-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="gz-input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">Тема</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="gz-input"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Сообщение *
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Опишите ваш вопрос..."
                  className="gz-input"
                />
              </div>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              <button type="submit" disabled={submitting} className="gz-btn-primary">
                {submitting ? 'Отправка...' : 'Отправить сообщение'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
