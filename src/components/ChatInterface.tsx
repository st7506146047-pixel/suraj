/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { OrderChat } from '../types.js';
import { Send, User, MessageCircle, Navigation } from 'lucide-react';

interface ChatInterfaceProps {
  chat: OrderChat[];
  onSendMessage: (text: string) => void;
  currentUserRole: 'customer' | 'rider';
  otherPartyName: string;
}

export default function ChatInterface({
  chat,
  onSendMessage,
  currentUserRole,
  otherPartyName,
}: ChatInterfaceProps) {
  const [text, setText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendMessage(text);
    setText('');
  };

  return (
    <div id="messenger-widget" className="bg-white border border-pink-150 rounded-2xl flex flex-col h-[320px] overflow-hidden shadow-sm">
      {/* Header bar */}
      <div className="bg-pink-50 px-4 py-2.5 border-b border-pink-100 flex items-center justify-between font-sans">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-slate-800">
            Chat Channel with {otherPartyName || "Delivery Partner"}
          </span>
        </div>
        <MessageCircle size={14} className="text-pink-500" />
      </div>

      {/* Messages container */}
      <div id="chat-messages-container" className="flex-1 p-3 overflow-y-auto space-y-2.5 flex flex-col bg-pink-50/10 font-sans">
        {chat.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
            <MessageCircle size={32} className="text-pink-200 mb-2" />
            <p className="text-xs text-slate-400 font-mono">No communication logs yet.</p>
          </div>
        ) : (
          chat.map((msg) => {
            if (msg.sender === 'system') {
              return (
                <div key={msg.id} className="self-center bg-pink-100 text-pink-700 text-[10px] font-mono py-1 px-3 rounded-full border border-pink-200 tracking-wide text-center font-bold">
                  {msg.text}
                </div>
              );
            }

            const isMine = msg.sender === currentUserRole;
            return (
              <div
                key={msg.id}
                className={`max-w-[85%] flex flex-col ${
                  isMine ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <div
                  className={`px-3 py-2 text-xs rounded-xl break-words leading-relaxed ${
                    isMine
                      ? 'bg-pink-500 text-white font-medium rounded-tr-none shadow-xs'
                      : 'bg-white text-slate-850 rounded-tl-none border border-pink-100 font-medium'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[9px] text-slate-400 mt-1 px-1 font-mono">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input submit form */}
      <form onSubmit={handleSend} className="p-2 bg-pink-50/50 border-t border-pink-100 flex items-center gap-2 font-sans">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Coordinate with ${currentUserRole === 'customer' ? 'Rider' : 'Customer'}...`}
          className="flex-1 bg-white border border-pink-150 text-slate-800 placeholder-slate-400 text-xs rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-pink-400 focus:border-pink-500 font-sans font-medium"
        />
        <button
          id="send-message-btn"
          type="submit"
          className="h-8 w-8 rounded-xl bg-pink-500 hover:bg-pink-600 text-white flex items-center justify-center transition-colors shadow-sm shrink-0 cursor-pointer"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
