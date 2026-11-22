import { useState } from "react";
import { ArrowLeft, Send, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/Logo";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";

export function AdminAiChat({ onBack }: { onBack: () => void }) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  return (
    <section className="javwave-chat" aria-label="AI Chat">
      <header className="javwave-chat-heading">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="Back to AI Studio"
            title="Back to AI Studio"
          >
            <ArrowLeft />
          </Button>
          <LogoMark className="h-8 w-8 shrink-0" />
          <div>
            <h3 className="text-base font-bold">AI Chat</h3>
            <p className="text-xs text-subtle">JavWave AI</p>
          </div>
        </div>
        <span role="status" className="flex items-center gap-1.5 text-xs text-warning">
          <WifiOff className="h-3.5 w-3.5" />
          Not connected
        </span>
      </header>
      <Conversation className="javwave-chat-history" aria-label="Message history">
        <ConversationContent className="gap-6 p-4 sm:p-6">
          <Message from="assistant">
            <span className="text-xs font-bold text-subtle">JavWave AI</span>
            <MessageContent>
              <MessageResponse>
                {
                  "Welcome to JavWave AI. I can help you manage the platform, prepare videos, review activity, and organize tasks.\n\nThe assistant is not connected yet, so I can’t reply or make changes to your platform."
                }
              </MessageResponse>
            </MessageContent>
          </Message>
          {messages.map((text, index) => (
            <Message from="user" key={index}>
              <span className="text-right text-xs font-bold text-subtle">You</span>
              <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
                <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]" dir="auto">
                  {text}
                </p>
              </MessageContent>
              <span className="text-right text-[11px] text-subtle">Local draft · Not sent</span>
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton
          aria-label="Scroll to latest message"
          title="Scroll to latest message"
        />
      </Conversation>
      <div className="javwave-chat-composer">
        <PromptInput
          onSubmit={({ text }) => {
            const message = text.trim();
            if (!message) return;
            setMessages((previous) => [...previous, message]);
            setDraft("");
          }}
        >
          <PromptInputTextarea
            aria-label="Message JavWave AI"
            placeholder="Message JavWave AI…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <PromptInputFooter>
            <span className="text-[11px] text-subtle">Not connected · Messages aren’t saved</span>
            <PromptInputSubmit
              status="ready"
              disabled={!draft.trim()}
              aria-label="Send"
              title="Send"
              size="icon-sm"
              className="shrink-0"
            >
              <Send className="h-4 w-4" />
            </PromptInputSubmit>
          </PromptInputFooter>
        </PromptInput>
      </div>
    </section>
  );
}
