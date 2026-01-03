"use client";
import React, { useState, useEffect, useRef } from "react";
import {
  Send,
  Users,
  MessageCircle,
  LogOut,
  CheckCheck,
  Check,
} from "lucide-react";
import { io, Socket } from "socket.io-client";

interface Message {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
  isRead?: boolean;
  sender?: {
    id: string;
    full_name: string;
    profilePhoto?: string;
  };
}

interface Conversation {
  chatId: string;
  participant?: {
    id: string;
    full_name: string;
    profilePhoto?: string;
  };
  lastMessage?: Message;
  updatedAt: string;
  unreadCount?: number;
}

interface ConversationResponse {
  conversationId: string;
  messages: Message[];
  participants: Array<{
    id: string;
    full_name: string;
    profilePhoto?: string;
  }>;
}

const PrivateChatApp = () => {
  // User 1 State
  const [user1Token, setUser1Token] = useState("");
  const [user1Socket, setUser1Socket] = useState<Socket | null>(null);
  const [user1Connected, setUser1Connected] = useState(false);
  const [user1Id, setUser1Id] = useState("");
  const [user1Messages, setUser1Messages] = useState<Message[]>([]);
  const [user1Input, setUser1Input] = useState("");
  const [user1Conversations, setUser1Conversations] = useState<Conversation[]>(
    []
  );
  const [user1SelectedConv, setUser1SelectedConv] = useState<string | null>(
    null
  );

  //--------- User 2 State--------------
  const [user2Token, setUser2Token] = useState("");
  const [user2Socket, setUser2Socket] = useState<Socket | null>(null);
  const [user2Connected, setUser2Connected] = useState(false);
  const [user2Id, setUser2Id] = useState("");
  const [user2Messages, setUser2Messages] = useState<Message[]>([]);
  const [user2Input, setUser2Input] = useState("");
  const [user2Conversations, setUser2Conversations] = useState<Conversation[]>(
    []
  );
  const [user2SelectedConv, setUser2SelectedConv] = useState<string | null>(
    null
  );

  const [recipientId, setRecipientId] = useState("");
  const [apiBaseUrl] = useState("https://jconnect-server.saikat.com.bd");

  const user1MessagesEndRef = useRef<HTMLDivElement>(null);
  const user2MessagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom
  const scrollToBottom = (ref: React.RefObject<HTMLDivElement>) => {
    ref.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom(user1MessagesEndRef);
  }, [user1Messages]);

  useEffect(() => {
    scrollToBottom(user2MessagesEndRef);
  }, [user2Messages]);

  // Connect User 1
  const connectUser1 = () => {
    if (!user1Token) return;

    const socket = io(`${apiBaseUrl}/dj/chat`, {
      auth: { token: `Bearer ${user1Token}` },
      transports: ["websocket"],
    });

    socket.on("private:success", (userId: string) => {
      setUser1Connected(true);
      setUser1Id(userId);
      console.log("User 1 connected:", userId);
    });

    socket.on("private:error", (error: { message: string }) => {
      console.error("User 1 error:", error);
      alert(`User 1 Error: ${error.message}`);
    });

    socket.on("private:new_message", (message: Message) => {
      setUser1Messages((prev) => [...prev, message]);
    });

    socket.on("private:conversation_list", (conversations: Conversation[]) => {
      setUser1Conversations(conversations);
    });

    socket.on(
      "private:new_conversation",
      (conversation: Conversation[] | ConversationResponse) => {
        if (Array.isArray(conversation)) {
          setUser1Conversations(conversation);
        } else {
          setUser1Messages(conversation.messages || []);
          setUser1SelectedConv(conversation.conversationId);
        }
      }
    );

    setUser1Socket(socket);
  };

  // Connect User 2
  const connectUser2 = () => {
    if (!user2Token) return;

    const socket = io(`${apiBaseUrl}/dj/chat`, {
      auth: { token: `Bearer ${user2Token}` },
      transports: ["websocket"],
    });

    socket.on("private:success", (userId: string) => {
      setUser2Connected(true);
      setUser2Id(userId);
      console.log("User 2 connected:", userId);
    });

    socket.on("private:error", (error: { message: string }) => {
      console.error("User 2 error:", error);
      alert(`User 2 Error: ${error.message}`);
    });

    socket.on("private:new_message", (message: Message) => {
      setUser2Messages((prev) => [...prev, message]);
    });

    socket.on("private:conversation_list", (conversations: Conversation[]) => {
      setUser2Conversations(conversations);
    });

    socket.on(
      "private:new_conversation",
      (conversation: Conversation[] | ConversationResponse) => {
        if (Array.isArray(conversation)) {
          setUser2Conversations(conversation);
        } else {
          setUser2Messages(conversation.messages || []);
          setUser2SelectedConv(conversation.conversationId);
        }
      }
    );

    setUser2Socket(socket);
  };

  // Disconnect Users
  const disconnectUser1 = () => {
    if (user1Socket) {
      user1Socket.disconnect();
      setUser1Connected(false);
      setUser1Socket(null);
      setUser1Messages([]);
      setUser1Conversations([]);
    }
  };

  const disconnectUser2 = () => {
    if (user2Socket) {
      user2Socket.disconnect();
      setUser2Connected(false);
      setUser2Socket(null);
      setUser2Messages([]);
      setUser2Conversations([]);
    }
  };

  // Send Message User 1
  const sendMessageUser1 = () => {
    if (!user1Input.trim() || !recipientId || !user1Socket) return;

    user1Socket.emit("private:send_message", {
      recipientId,
      content: user1Input,
      files: [],
    });

    setUser1Input("");
  };

  // Send Message User 2
  const sendMessageUser2 = () => {
    if (!user2Input.trim() || !user1Id || !user2Socket) return;

    user2Socket.emit("private:send_message", {
      recipientId: user1Id,
      content: user2Input,
      files: [],
    });

    setUser2Input("");
  };

  // Load Conversations
  const loadUser1Conversations = () => {
    if (user1Socket) {
      user1Socket.emit("private:load_conversations");
    }
  };

  const loadUser2Conversations = () => {
    if (user2Socket) {
      user2Socket.emit("private:load_conversations");
    }
  };

  // Load Single Conversation
  const loadUser1Conversation = (convId: string) => {
    if (user1Socket) {
      user1Socket.emit("private:load_single_conversation", convId);
    }
  };

  const loadUser2Conversation = (convId: string) => {
    if (user2Socket) {
      user2Socket.emit("private:load_single_conversation", convId);
    }
  };

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderChatWindow = (
    title: string,
    connected: boolean,
    userId: string,
    messages: Message[],
    input: string,
    setInput: (value: string) => void,
    sendMessage: () => void,
    messagesEndRef: React.RefObject<HTMLDivElement>,
    loadConversations: () => void,
    conversations: Conversation[],
    loadConversation: (convId: string) => void,
    isUser1: boolean = true
  ) => (
    <div className="flex-1 flex flex-col bg-gray-600 rounded-lg overflow-hidden shadow-lg">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MessageCircle className="w-6 h-6" />
          <div>
            <h2 className="font-bold text-lg">{title}</h2>
            {userId && (
              <p className="text-xs text-blue-100">
                ID: {userId.substring(0, 8)}...
              </p>
            )}
          </div>
        </div>
        {connected && (
          <button
            onClick={loadConversations}
            className="bg-blue-500 hover:bg-blue-400 px-3 py-1 rounded text-sm flex items-center gap-2"
          >
            <Users className="w-4 h-4" />
            Conversations
          </button>
        )}
      </div>

      {/* Connection Status */}
      <div className="bg-gray-400 px-4 py-2 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              connected ? "bg-green-500" : "bg-red-500"
            }`}
          />
          <span className="text-sm font-medium">
            {connected ? "Connected" : "Disconnected"}
          </span>
        </div>
        {conversations.length > 0 && (
          <span className="text-xs text-gray-500">
            {conversations.length} conversation(s)
          </span>
        )}
      </div>

      {/* Conversations List */}
      {conversations.length > 0 && (
        <div className="bg-gray-500 border-b max-h-32 overflow-y-auto">
          {conversations.map((conv) => (
            <div
              key={conv.chatId}
              onClick={() => loadConversation(conv.chatId)}
              className="px-4 py-2 hover:bg-gray-50 cursor-pointer border-b last:border-b-0 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold text-sm">
                  {conv.participant?.full_name?.[0] || "U"}
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {conv.participant?.full_name || "Unknown User"}
                  </p>
                  {conv.lastMessage && (
                    <p className="text-xs text-gray-500 truncate max-w-xs">
                      {conv.lastMessage.content}
                    </p>
                  )}
                </div>
              </div>
              {(conv.unreadCount ?? 0) > 0 && (
                <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                  {conv.unreadCount}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center text-gray-400 mt-20">
            <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p>No messages yet. Start a conversation!</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isOwnMessage = msg.senderId === userId;
            return (
              <div
                key={msg.id || index}
                className={`flex ${
                  isOwnMessage ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                    isOwnMessage
                      ? "bg-blue-600 text-white rounded-br-none"
                      : "bg-white text-gray-800 rounded-bl-none shadow"
                  }`}
                >
                  {!isOwnMessage && msg.sender && (
                    <p className="text-xs font-semibold text-gray-600 mb-1">
                      {msg.sender.full_name}
                    </p>
                  )}
                  <p className="text-sm break-words">{msg.content}</p>
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span
                      className={`text-xs ${
                        isOwnMessage ? "text-blue-100" : "text-gray-400"
                      }`}
                    >
                      {formatTime(msg.createdAt)}
                    </span>
                    {isOwnMessage &&
                      (msg.isRead ? (
                        <CheckCheck className="w-3 h-3 text-blue-200" />
                      ) : (
                        <Check className="w-3 h-3 text-blue-200" />
                      ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      {connected && (
        <div className="bg-gray-400 text-red-500 border-t p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Type a message..."
              className="flex-1 px-4 py-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={sendMessage}
              className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-6 text-gray-800">
          Private Chat - Two User Demo
        </h1>

        {/* Connection Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* User 1 Connection */}
          <div className="bg-white text-blue-600 p-4 rounded-lg shadow">
            <h3 className="font-bold text-lg mb-3 text-blue-600">
              User 1 Connection
            </h3>
            {!user1Connected ? (
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Enter User 1 JWT Token"
                  value={user1Token}
                  onChange={(e) => setUser1Token(e.target.value)}
                  className="w-full px-3 py-2 text-blue-600 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="Recipient ID (User 2 ID)"
                  value={recipientId}
                  onChange={(e) => setRecipientId(e.target.value)}
                  className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={connectUser1}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded font-medium"
                >
                  Connect User 1
                </button>
              </div>
            ) : (
              <button
                onClick={disconnectUser1}
                className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded font-medium flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Disconnect User 1
              </button>
            )}
          </div>

          {/* User 2 Connection */}
          <div className="bg-white text-red-600 p-4 rounded-lg shadow">
            <h3 className="font-bold text-lg mb-3 text-green-600">
              User 2 Connection
            </h3>
            {!user2Connected ? (
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Enter User 2 JWT Token"
                  value={user2Token}
                  onChange={(e) => setUser2Token(e.target.value)}
                  className="w-full px-3 py-2 border bg-red-500 text-white rounded focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <button
                  onClick={connectUser2}
                  className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded font-medium"
                >
                  Connect User 2
                </button>
              </div>
            ) : (
              <button
                onClick={disconnectUser2}
                className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded font-medium flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Disconnect User 2
              </button>
            )}
          </div>
        </div>

        {/* Chat Windows */}
        <div
          className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          style={{ height: "600px" }}
        >
          {renderChatWindow(
            "User 1 Chat",
            user1Connected,
            user1Id,
            user1Messages,
            user1Input,
            setUser1Input,
            sendMessageUser1,
            user1MessagesEndRef,
            loadUser1Conversations,
            user1Conversations,
            loadUser1Conversation,
            true
          )}

          {renderChatWindow(
            "User 2 Chat",
            user2Connected,
            user2Id,
            user2Messages,
            user2Input,
            setUser2Input,
            sendMessageUser2,
            user2MessagesEndRef,
            loadUser2Conversations,
            user2Conversations,
            loadUser2Conversation,
            false
          )}
        </div>

        {/* Instructions */}
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h4 className="font-bold text-yellow-800 mb-2">📝 Instructions:</h4>
          <ol className="text-sm text-yellow-700 space-y-1 list-decimal list-inside">
            <li>Enter JWT tokens for both users</li>
            <li>For User 1, enter User 2's ID as recipient</li>
            <li>Click "Connect" for both users</li>
            <li>Start chatting - messages appear in real-time!</li>
            <li>Click "Conversations" to see conversation list</li>
            <li>Click on a conversation to load messages</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default PrivateChatApp;
