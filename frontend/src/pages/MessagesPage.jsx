import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BellRing, CalendarCheck2, FileText, Paperclip, SendHorizontal } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const formatUnreadCount = (conversation, role) =>
  role === "contractor" ? conversation.unread_contractor_count || 0 : conversation.unread_homeowner_count || 0;

const toDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function MessagesPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("conversation") || "");
  const [thread, setThread] = useState(null);
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [followUpForm, setFollowUpForm] = useState({ title: "", due_at: "", note: "" });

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

  const loadThread = useCallback(async () => {
    if (!selectedId) return;
    try {
      const data = await api.getConversation(selectedId);
      setThread(data);
      await loadConversations();
    } catch (error) {
      console.error(error);
    }
  }, [loadConversations, selectedId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    loadThread();
  }, [loadThread]);

  const selectedConversation = useMemo(() => thread?.conversation || null, [thread]);
  const unreadCount = useMemo(
    () => conversations.reduce((total, conversation) => total + formatUnreadCount(conversation, user?.role), 0),
    [conversations, user?.role],
  );
  const openFollowUps = useMemo(
    () => selectedConversation?.follow_ups?.filter((item) => item.status !== "done") || [],
    [selectedConversation],
  );

  const handleAttachments = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    try {
      const mapped = await Promise.all(
        files.map(async (file) => ({
          file_name: file.name,
          mime_type: file.type,
          size_bytes: file.size,
          data_url: await toDataUrl(file),
        })),
      );
      setAttachments((current) => [...current, ...mapped]);
    } catch (error) {
      console.error(error);
      toast.error("Could not attach the selected files.");
    } finally {
      event.target.value = "";
    }
  };

  const sendMessage = async () => {
    if (!selectedId || (!draft.trim() && !attachments.length)) {
      toast.error("Write a message or attach a file.");
      return;
    }

    try {
      await api.sendMessage(selectedId, { content: draft.trim(), attachments });
      setDraft("");
      setAttachments([]);
      toast.success("Message sent.");
      await loadThread();
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.detail || "Could not send the message.");
    }
  };

  const addFollowUp = async () => {
    if (!selectedId || !followUpForm.title || !followUpForm.due_at) {
      toast.error("Add a follow-up title and due date.");
      return;
    }
    try {
      await api.addConversationFollowUp(selectedId, {
        title: followUpForm.title,
        due_at: new Date(followUpForm.due_at).toISOString(),
        note: followUpForm.note,
        assignee_role: user?.role || "contractor",
      });
      setFollowUpForm({ title: "", due_at: "", note: "" });
      toast.success("Follow-up added.");
      await loadThread();
    } catch (error) {
      console.error(error);
      toast.error("Could not add the follow-up.");
    }
  };

  const toggleFollowUp = async (followUpId) => {
    try {
      await api.toggleConversationFollowUp(selectedId, followUpId);
      await loadThread();
    } catch (error) {
      console.error(error);
      toast.error("Could not update the follow-up.");
    }
  };

  return (
    <div className="page-reveal bg-slate-50">
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="content-shell space-y-5">
          <Badge className="rounded-full bg-blue-50 px-4 py-1 text-blue-700" data-testid="messages-badge">Secure messaging</Badge>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-5xl font-semibold text-slate-900 md:text-6xl" data-testid="messages-heading">Inbox built for fast replies, clear follow-ups, and mobile-first messaging.</h1>
              <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600 md:text-lg" data-testid="messages-description">
                Homeowners still start the conversation. After that, both sides can keep the thread moving with unread states, attachments, and action-oriented follow-ups.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700" data-testid="messages-unread-card">
                <div className="flex items-center gap-2 font-medium text-slate-900"><BellRing className="h-4 w-4 text-orange-600" /> Unread messages</div>
                <p className="mt-2 text-2xl font-semibold">{unreadCount}</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700" data-testid="messages-followup-card">
                <div className="flex items-center gap-2 font-medium text-slate-900"><CalendarCheck2 className="h-4 w-4 text-emerald-600" /> Open follow-ups</div>
                <p className="mt-2 text-2xl font-semibold">{openFollowUps.length}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell pt-8">
        <div className="content-shell grid gap-6 xl:grid-cols-[0.34fr_0.66fr]">
          <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-4 p-6 md:p-8">
              <div>
                <p className="eyebrow">Inbox</p>
                <h2 className="text-3xl font-semibold text-slate-900">Conversations</h2>
              </div>
              <div className="space-y-3">
                {conversations.length ? (
                  conversations.map((conversation, index) => {
                    const unread = formatUnreadCount(conversation, user?.role);
                    return (
                      <button
                        key={conversation.id}
                        type="button"
                        onClick={() => setSelectedId(conversation.id)}
                        className={`w-full rounded-3xl border p-4 text-left transition-colors ${selectedId === conversation.id ? "border-orange-300 bg-orange-50" : "border-slate-200 bg-slate-50"}`}
                        data-testid={`conversation-list-item-${index}`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-semibold text-slate-900">{user?.role === "contractor" ? conversation.homeowner_name : conversation.contractor_company_name}</p>
                          {unread ? <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-white" data-testid={`conversation-unread-badge-${index}`}>{unread}</span> : null}
                        </div>
                        <p className="mt-2 line-clamp-2 text-sm text-slate-600">{conversation.last_message_preview || conversation.subject}</p>
                        {conversation.follow_ups?.some((item) => item.status !== "done") ? (
                          <p className="mt-2 text-xs font-medium uppercase tracking-[0.18em] text-orange-700">Follow-up due</p>
                        ) : null}
                      </button>
                    );
                  })
                ) : (
                  <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600" data-testid="conversation-empty-state">
                    {user?.role === "homeowner" ? "Start a conversation from a matched contractor card in your profile." : "A contractor can only reply after a homeowner starts the conversation."}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
              <CardContent className="space-y-6 p-6 md:p-8">
                {selectedConversation ? (
                  <>
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <p className="eyebrow">Selected thread</p>
                        <h2 className="text-3xl font-semibold text-slate-900" data-testid="selected-conversation-title">{selectedConversation.subject}</h2>
                        <p className="mt-2 text-sm text-slate-600">{user?.role === "contractor" ? selectedConversation.homeowner_name : selectedConversation.contractor_company_name}</p>
                      </div>
                      <Badge className="w-fit rounded-full bg-slate-900 text-white" data-testid="selected-conversation-badge">{user?.role}</Badge>
                    </div>

                    {openFollowUps.length ? (
                      <div className="grid gap-3">
                        {openFollowUps.map((followUp, index) => (
                          <div key={followUp.id} className="rounded-3xl border border-orange-200 bg-orange-50 p-4 text-sm text-slate-700" data-testid={`followup-open-card-${index}`}>
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="font-semibold text-slate-900">{followUp.title}</p>
                                <p className="mt-1 text-slate-600">Due {new Date(followUp.due_at).toLocaleString()}</p>
                                {followUp.note ? <p className="mt-2">{followUp.note}</p> : null}
                              </div>
                              <Button variant="outline" className="rounded-full" onClick={() => toggleFollowUp(followUp.id)} data-testid={`followup-toggle-button-${index}`}>
                                Mark done
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div className="max-h-[360px] space-y-3 overflow-y-auto rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4" data-testid="message-thread-container">
                      {thread?.messages?.map((message, index) => {
                        const mine = message.sender_role === user?.role;
                        return (
                          <div key={message.id} className={`max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-6 ${mine ? "ml-auto bg-slate-900 text-white" : "bg-white text-slate-700"}`} data-testid={`message-bubble-${index}`}>
                            {message.content ? <p>{message.content}</p> : null}
                            {message.attachments?.length ? (
                              <div className="mt-3 grid gap-3 sm:grid-cols-2" data-testid={`message-attachments-${index}`}>
                                {message.attachments.map((attachment) => (
                                  <div key={attachment.id} className={`overflow-hidden rounded-2xl border ${mine ? "border-white/15 bg-white/10" : "border-slate-200 bg-slate-50"}`}>
                                    {attachment.mime_type.startsWith("image/") ? (
                                      <img src={attachment.data_url} alt={attachment.file_name} className="aspect-[4/3] w-full object-cover object-center" />
                                    ) : (
                                      <div className="flex items-center gap-3 p-4">
                                        <FileText className="h-5 w-5 text-red-500" />
                                        <div>
                                          <p className="font-medium">{attachment.file_name}</p>
                                          <a href={attachment.data_url} download={attachment.file_name} className="text-xs underline">Download PDF</a>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : null}
                            <p className={`mt-2 text-xs ${mine ? "text-slate-300" : "text-slate-400"}`}>{new Date(message.created_at).toLocaleString()}</p>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-slate-600" data-testid="messages-thread-empty-state">
                    Choose a conversation from the inbox to open the thread.
                  </div>
                )}
              </CardContent>
            </Card>

            {selectedConversation ? (
              <div className="grid gap-6 xl:grid-cols-[0.62fr_0.38fr]">
                <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                  <CardContent className="space-y-4 p-6 md:p-8">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="eyebrow">Compose</p>
                        <h3 className="text-2xl font-semibold text-slate-900">Push-style reply composer</h3>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700" data-testid="message-attachment-trigger">
                        <Paperclip className="h-4 w-4" /> Add files
                        <input type="file" accept="image/*,application/pdf" multiple className="hidden" onChange={handleAttachments} />
                      </label>
                    </div>
                    {attachments.length ? (
                      <div className="grid gap-3 md:grid-cols-2" data-testid="message-attachment-staging-area">
                        {attachments.map((attachment, index) => (
                          <div key={`${attachment.file_name}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-medium">{attachment.file_name}</p>
                              <button type="button" onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="text-xs font-medium text-orange-700" data-testid={`remove-attachment-button-${index}`}>
                                Remove
                              </button>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">{attachment.mime_type} · {(attachment.size_bytes / 1024).toFixed(0)} KB</p>
                          </div>
                        ))}
                      </div>
                    ) : null}
                    <Textarea rows={5} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write your message" className="rounded-3xl" data-testid="message-compose-textarea" />
                    <div className="sticky bottom-20 rounded-3xl border border-slate-200 bg-white/90 p-3 backdrop-blur md:bottom-24">
                      <Button className="w-full rounded-full bg-orange-600 hover:bg-orange-700" onClick={sendMessage} data-testid="message-send-button">
                        <SendHorizontal className="mr-2 h-4 w-4" /> Send message
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-[2rem] border-slate-200 bg-white shadow-sm">
                  <CardContent className="space-y-4 p-6 md:p-8">
                    <div>
                      <p className="eyebrow">Follow-up tools</p>
                      <h3 className="text-2xl font-semibold text-slate-900">Keep the thread moving</h3>
                    </div>
                    <Input value={followUpForm.title} onChange={(event) => setFollowUpForm((current) => ({ ...current, title: event.target.value }))} placeholder="Follow-up title" className="h-12 rounded-2xl" data-testid="followup-title-input" />
                    <Input type="datetime-local" value={followUpForm.due_at} onChange={(event) => setFollowUpForm((current) => ({ ...current, due_at: event.target.value }))} className="h-12 rounded-2xl" data-testid="followup-due-date-input" />
                    <Textarea rows={4} value={followUpForm.note} onChange={(event) => setFollowUpForm((current) => ({ ...current, note: event.target.value }))} placeholder="Optional note" className="rounded-3xl" data-testid="followup-note-textarea" />
                    <Button className="w-full rounded-full bg-slate-900 hover:bg-slate-800" onClick={addFollowUp} data-testid="followup-add-button">
                      <CalendarCheck2 className="mr-2 h-4 w-4" /> Add follow-up
                    </Button>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}