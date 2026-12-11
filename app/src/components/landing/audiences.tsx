import { ChatAvatar } from "@/components/chat/chat-avatar";
import { ChatWindow } from "@/components/chat/chat-window";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { audiences } from "@/content/landing";
import { ExampleThread } from "./example-thread";
import { ExampleLabel, Section, SectionTitle } from "./section";

const { chats } = audiences;

/** Three kinds of group, shown as an inbox: pick a chat to read it. */
export function Audiences() {
  return (
    <Section id="who-its-for" className="flex flex-col gap-12">
      <SectionTitle>{audiences.title}</SectionTitle>

      <Tabs
        defaultValue={chats[0].id}
        className="grid gap-6 *:min-w-0 lg:grid-cols-[22rem_1fr] lg:gap-10"
      >
        <TabsList variant="list" className="self-start">
          {chats.map((chat) => (
            <TabsTrigger key={chat.id} value={chat.id}>
              <ChatAvatar name={chat.title} className="size-11" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-base font-semibold">
                  {chat.title}
                </span>
                <span className="truncate text-sm text-muted-foreground">
                  {chat.preview}
                </span>
              </span>
              <Badge variant="outline">{chat.kind}</Badge>
            </TabsTrigger>
          ))}
        </TabsList>

        {chats.map((chat) => (
          <TabsContent
            key={chat.id}
            value={chat.id}
            className="flex flex-col gap-3"
          >
            <ChatWindow
              title={chat.title}
              subtitle={chat.kind}
              className="min-h-[34rem] bg-foreground/8"
            >
              <ExampleThread steps={chat.thread} pool={chat.pool} />
            </ChatWindow>
            <ExampleLabel className="text-center" />
          </TabsContent>
        ))}
      </Tabs>
    </Section>
  );
}
