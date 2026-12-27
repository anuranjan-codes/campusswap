import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Send, MapPin, Lock, IndianRupee, Wifi } from 'lucide-react';
import api, { API_BASE } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { MEETUP_SPOTS } from '../data/mockData';

export default function ChatPage({ showToast }) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [threads, setThreads] = useState([]);
  const [text, setText] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const stompRef = useRef(null);

  const activeThreadId = Number(searchParams.get('thread')) || threads[0]?.id || null;
  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0] || null;

  useEffect(() => {
    if (!user) return;
    api.get('/chats').then((res) => setThreads(res.data)).catch(() => {});
  }, [user]);

  // Connect STOMP over SockJS to Spring WebSocket (/ws)
  useEffect(() => {
    if (!activeThread) return;

    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_BASE}/ws`),
      reconnectDelay: 3000,
      onConnect: () => {
        setWsConnected(true);
        client.subscribe(`/topic/chats/${activeThread.id}`, (frame) => {
          const incoming = JSON.parse(frame.body);
          setThreads((prev) =>
            prev.map((t) => {
              if (t.id !== incoming.threadId) return t;
              if (t.messages.some((m) => m.id === incoming.id)) return t;
              return { ...t, messages: [...t.messages, incoming] };
            })
          );
        });
      },
      onDisconnect: () => setWsConnected(false),
      onWebSocketClose: () => setWsConnected(false),
    });

    client.activate();
    stompRef.current = client;

    return () => {
      setWsConnected(false);
      client.deactivate();
    };
  }, [activeThread?.id]);

  const sendMessage = async (msgText) => {
    if (!activeThread || !msgText.trim() || !user) return;
    if (stompRef.current?.connected) {
      stompRef.current.publish({
        destination: `/app/chat/${activeThread.id}`,
        body: JSON.stringify({ text: msgText.trim(), senderId: user.id }),
      });
    } else {
      const res = await api.post(`/chats/${activeThread.id}/messages`, {
        text: msgText.trim(),
        senderId: user.id,
      });
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id ? { ...t, messages: [...t.messages, res.data] } : t
        )
      );
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const msg = text;
    setText('');
    await sendMessage(msg);
  };

  const handleMeetupChange = async (spot) => {
    if (!activeThread) return;
    const res = await api.patch(`/chats/${activeThread.id}/meetup`, { meetupSpot: spot });
    setThreads((prev) => prev.map((t) => (t.id === activeThread.id ? res.data : t)));
    showToast(`Meetup spot set to ${spot}`);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#D4E6E9] bg-white p-8 text-center shadow-xs">
        <Lock className="mx-auto h-9 w-9 text-[#135D66]" />
        <h1 className="mt-3 font-display text-xl font-bold text-[#0D3B49]">Sign in to view your chats</h1>
        <p className="mt-1 text-sm text-slate-500">
          Private buyer–seller messages are only visible to verified campus students.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block rounded-xl bg-[#135D66] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D3B49]"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-[72vh] overflow-hidden rounded-2xl border border-[#D4E6E9] bg-white shadow-sm flex-col md:flex-row">
      {/* Thread list */}
      <div className="w-full border-b border-[#D4E6E9] bg-[#F4F8F9] md:w-72 md:border-b-0 md:border-r overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#D4E6E9] px-4 py-3.5">
          <h1 className="font-display text-base font-bold text-[#0D3B49]">Private Chats</h1>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              wsConnected ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
            }`}
          >
            <Wifi className="h-3 w-3" /> {wsConnected ? 'STOMP Live' : 'REST'}
          </span>
        </div>

        {threads.length === 0 ? (
          <p className="p-4 text-xs text-slate-500">
            No conversations yet. Open any listing and click &ldquo;Chat with Seller&rdquo;.
          </p>
        ) : (
          threads.map((t) => {
            const isSelected = activeThread?.id === t.id;
            const peerName = user && t.buyerId === user.id ? t.sellerName : t.buyerName;
            return (
              <button
                key={t.id}
                onClick={() => setSearchParams({ thread: t.id })}
                className={`w-full border-b border-[#E3EFF1] px-4 py-3 text-left transition ${
                  isSelected ? 'bg-white border-l-4 border-l-[#135D66]' : 'hover:bg-white/60'
                }`}
              >
                <p className="truncate text-sm font-semibold text-[#0D3B49]">{t.listingTitle}</p>
                <p className="mt-0.5 text-xs text-slate-500">with {peerName}</p>
              </button>
            );
          })
        )}
      </div>

      {/* Active thread */}
      <div className="flex flex-1 flex-col">
        {activeThread ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4E6E9] px-4 py-3">
              <div>
                <h2 className="text-sm font-bold text-[#0D3B49]">{activeThread.listingTitle}</h2>
                <p className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Lock className="h-3 w-3 text-[#135D66]" /> Phone numbers stay hidden
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-xs font-medium text-[#9A5B10]">
                  <MapPin className="h-3.5 w-3.5 text-[#E08E26]" /> Meetup:
                </span>
                <select
                  value={activeThread.meetupSpot}
                  onChange={(e) => handleMeetupChange(e.target.value)}
                  className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-[#0D3B49]"
                >
                  {MEETUP_SPOTS.map((spot) => (
                    <option key={spot} value={spot}>{spot}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FBFC] p-4">
              {activeThread.messages.map((msg) => {
                const isMine = user && msg.senderId === user.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-xs ${
                        isMine
                          ? 'bg-[#135D66] text-white rounded-br-xs'
                          : 'bg-white text-[#0D3B49] border border-[#D4E6E9] rounded-bl-xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-1 text-[10px] text-slate-400">
                      {msg.senderName} •{' '}
                      {msg.sentAt
                        ? new Date(msg.sentAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'now'}
                    </span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-[#D4E6E9] bg-white p-3"
            >
              <button
                type="button"
                onClick={() => sendMessage('Offer: Can we meet at campus and inspect the item?')}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs font-semibold text-[#C2781A] hover:bg-amber-100"
              >
                <IndianRupee className="h-3.5 w-3.5" /> Offer
              </button>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-3 py-2 text-sm focus:border-[#135D66] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#135D66] p-2.5 text-white hover:bg-[#0D3B49]"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6 text-sm text-slate-400">
            Select a conversation to start messaging
          </div>
        )}
      </div>
    </div>
  );
}
