import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, ChevronRight } from "lucide-react";
import { fetchConversations, type Conversation } from "@/lib/bartar-api";

export default function MessagesList() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConversations()
      .then(setConversations)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Messages</h1>
        <p className="text-muted-foreground mt-1">Communication regarding your trades and orders.</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : conversations.length === 0 ? (
        <Card className="border-dashed bg-muted/20">
          <CardContent className="py-20 text-center text-muted-foreground flex flex-col items-center">
            <MessageSquare className="h-10 w-10 mb-4 opacity-20" />
            <p className="font-medium text-lg">No active chats</p>
            <p className="text-sm mt-1 max-w-md">Your messages will appear here once you initiate an escrow trade or an order requires discussion.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => (
            <Link key={conv.tradeId} href={`/messages/${conv.tradeId}`} className="block">
              <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
                <CardContent className="flex items-center gap-4 py-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">
                        {conv.otherUser.businessName || `${conv.otherUser.firstName} ${conv.otherUser.lastName}`}
                      </span>
                      {conv.unread && <Badge variant="default" className="h-2 w-2 rounded-full p-0" />}
                    </div>
                    <p className="text-sm text-muted-foreground truncate mt-0.5">{conv.lastMessage.content}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(conv.lastMessage.createdAt).toLocaleDateString()} · {conv.otherUser.role.replace(/_/g, " ")}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
