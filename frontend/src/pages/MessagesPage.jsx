import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SendHorizontal } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export default function MessagesPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("conversation") || "");
  const [thread, setThread] = useState(null);
  const [draft, setDraft] = useState("");

  const loadConversations = useCallback(async () => {
    try {
      const data = await api.listConversations();
      setConversations(data.items || []);
      if (!selectedId && data.items?.[0]?.id) {
        setSelectedId(data.items[0].id);
      }
    } catch (error) {
      console.error(error);
    }
  }, [selectedId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!selectedId) return;
    api.getConversation(selectedId).then(setThread).catch(console.error);
  }, [selectedId]);

  const selectedConversation = useMemo(() => thread?.conversation || null, [thread]);

  const sendMessage = async () => {
    if (!selectedId || !draft.trim()) {
      toast.error("Choose a conversation and write a message.");
      return;
    }

    try {
      await api.sendMessage(selectedId, { content: draft.trim() });
      setDraft("");
      toast.success("Message sent.");
      const updatedThread = await api.getConversation(selectedId);
      setThread(updatedThread);
      loadConversations();
    } catch (error) {
      console.error(error);
      toast.error("Could not send the message.");
    }
  };

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="content-shell space-y-3">
          <Badge className="rounded-full bg-blue-50 px-4 py-1 text-blue-700" data-testid="messages-badge">Secure messaging</Badge>
          <h1 className="text-5xl font-semibold text-slate-900 md:text-6xl" data-testid="messages-heading">Keep communication clear and role-aware.</h1>
          <p className="max-w-3xl text-base leading-7 text-slate-600 md:text-lg" data-testid="messages-description">
            Homeowners initiate the thread. Contractors reply only after receiving it. Once opened, both sides can continue the conversation here.
          </p>
        </div>
      </section>

      <section className="section-shell">
        <div className="content-shell grid gap-6 xl:grid-cols-[0.38fr_0.62fr]">
          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-4 p-6 md:p-8">
              <div>
                <p className="eyebrow">Inbox</p>
                <h2 className="text-3xl font-semibold text-slate-900">Conversations</h2>
              </div>
              <div className="space-y-3">
                {conversations.length ? conversations.map((conversation, index) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => setSelectedId(conversation.id)}
                    className={`w-full rounded-3xl border p-4 text-left transition-colors ${selectedId === conversation.id ? "border-orange-300 bg-orange-50" : "border-slate-200 bg-slate-50"}`}
                    data-testid={`conversation-list-item-${index}`}
                  >
                    <p className="font-semibold text-slate-900">{user?.role === "contractor" ? conversation.homeowner_name : conversation.contractor_company_name}</p>
                    <p className="mt-1 text-sm text-slate-600">{conversation.last_message_preview || conversation.subject}</p>
                  </button>
                )) : (
                  <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600" data-testid="conversation-empty-state">
                    {user?.role === "homeowner" ? "Start a conversation from a matched contractor card in your profile." : "A contractor can only reply after a homeowner starts the conversation."}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-6 p-6 md:p-8">
              {selectedConversation ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="eyebrow">Selected thread</p>
                      <h2 className="text-3xl font-semibold text-slate-900" data-testid="selected-conversation-title">{selectedConversation.subject}</h2>
                    </div>
                    <Badge className="rounded-full bg-slate-900 text-white" data-testid="selected-conversation-badge">{user?.role}</Badge>
                  </div>

                  <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4" data-testid="message-thread-container">
                    {thread?.messages?.map((message, index) => {
                      const mine = message.sender_role === user?.role;
                      return (
                        <div key={message.id} className={`max-w-[80%] rounded-3xl px-4 py-3 text-sm leading-6 ${mine ? "ml-auto bg-slate-900 text-white" : "bg-white text-slate-700"}`} data-testid={`message-bubble-${index}`}>
                          {message.content}
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-3">
                    <Textarea rows={5} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write your message" className="rounded-3xl" data-testid="message-compose-textarea" />
                    <Button className="rounded-full bg-orange-600 hover:bg-orange-700" onClick={sendMessage} data-testid="message-send-button">
                      <SendHorizontal className="mr-2 h-4 w-4" /> Send message
                    </Button>
                  </div>
                </>
              ) : (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-slate-600" data-testid="messages-thread-empty-state">
                  Choose a conversation from the inbox to open the thread.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}