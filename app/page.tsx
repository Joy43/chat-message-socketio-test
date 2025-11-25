"use client";
import React, { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import {
  Send,
  Users,
  MessageCircle,
  User,
  Image,
  Video,
  FileText,
  LogOut,
} from "lucide-react";

interface Message {
  id: string;
  chatId: string;
  content: string;
  mediaUrl: string | null;
  mediaType: string | null;
  sender: {
    id: string;
    email: string;
    profile: { name: string; avatarUrl: string | null } | null;
  };
  receiver: {
    id: string;
    email: string;
    profile: { name: string; avatarUrl: string | null } | null;
  } | null;
  createdAt: string;
}

interface Chat {
  id: string;
  participants: Array<{
    userId: string;
    user: {
      id: string;
      profile: { name: string; avatarUrl: string | null };
    };
  }>;
  messages: Array<{
    id: string;
    content: string;
    createdAt: string;
    senderId: string;
  }>;
  unread: number;
}

interface UserChat {
  socket: Socket | null;
  userId: string;
  messages: Message[];
  isConnected: boolean;
  chats: Chat[];
  selectedChatId: string | null;
}

export default function RealWorldChatUI() {
  const [jwt1, setJwt1] = useState("");
  const [user1, setUser1] = useState<UserChat>({
    socket: null,
    userId: "",
    messages: [],
    isConnected: false,
    chats: [],
    selectedChatId: null,
  });
  const [input1, setInput1] = useState("");
  const [mediaUrl1, setMediaUrl1] = useState("");
  const [mediaType1, setMediaType1] = useState<string>("IMAGE");

  const [jwt2, setJwt2] = useState("");
  const [user2, setUser2] = useState<UserChat>({
    socket: null,
    userId: "",
    messages: [],
    isConnected: false,
    chats: [],
    selectedChatId: null,
  });
  const [input2, setInput2] = useState("");
  const [mediaUrl2, setMediaUrl2] = useState("");
  const [mediaType2, setMediaType2] = useState<string>("IMAGE");

  const [showMediaInput1, setShowMediaInput1] = useState(false);
  const [showMediaInput2, setShowMediaInput2] = useState(false);

  const messages1EndRef = useRef<HTMLDivElement>(null);
  const messages2EndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom(messages1EndRef);
  }, [user1.messages]);

  useEffect(() => {
    scrollToBottom(messages2EndRef);
  }, [user2.messages]);

  const fetchChats = async (userNum: 1 | 2, token: string) => {
    try {
      const response = await fetch("http://localhost:5056/chat/my", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const chats = await response.json();
        if (userNum === 1) {
          setUser1((prev) => ({ ...prev, chats }));
        } else {
          setUser2((prev) => ({ ...prev, chats }));
        }
        console.log(`💬 User ${userNum} chats loaded:`, chats);
      }
    } catch (error) {
      console.error(`Failed to fetch chats for User ${userNum}:`, error);
    }
  };

  const fetchMessages = async (
    userNum: 1 | 2,
    token: string,
    chatId: string
  ) => {
    try {
      const response = await fetch(
        `http://localhost:5056/chat/${chatId}/messages`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.ok) {
        const messages = await response.json();
        if (userNum === 1) {
          setUser1((prev) => ({
            ...prev,
            messages: messages.reverse(),
            selectedChatId: chatId,
          }));
        } else {
          setUser2((prev) => ({
            ...prev,
            messages: messages.reverse(),
            selectedChatId: chatId,
          }));
        }
        console.log(`📜 User ${userNum} messages loaded:`, messages);
      }
    } catch (error) {
      console.error(`Failed to fetch messages for User ${userNum}:`, error);
    }
  };

  const connectUser = (userNum: 1 | 2, token: string) => {
    if (!token.trim()) {
      alert(`Please enter JWT token for User ${userNum}`);
      return;
    }

    const socket = io("ws://localhost:5056/chat", {
      auth: { token },
      transports: ["websocket"],
    });

    socket.on("connect", () => {
      console.log(`✅ User ${userNum} connected`);
      if (userNum === 1) {
        setUser1((prev) => ({ ...prev, isConnected: true }));
      } else {
        setUser2((prev) => ({ ...prev, isConnected: true }));
      }
      fetchChats(userNum, token);
    });

    socket.on("disconnect", () => {
      console.log(`❌ User ${userNum} disconnected`);
      if (userNum === 1) {
        setUser1((prev) => ({ ...prev, isConnected: false }));
      } else {
        setUser2((prev) => ({ ...prev, isConnected: false }));
      }
    });

    socket.on("chat:message_receive", (message: Message) => {
      console.log(
        `📨 User ${userNum} RECEIVED:`,
        JSON.stringify(message, null, 2)
      );
      if (userNum === 1) {
        setUser1((prev) => ({
          ...prev,
          messages: [...prev.messages, message],
          userId: message.receiver?.id || prev.userId,
        }));
      } else {
        setUser2((prev) => ({
          ...prev,
          messages: [...prev.messages, message],
          userId: message.receiver?.id || prev.userId,
        }));
      }
      fetchChats(userNum, token);
    });

    socket.on("chat:message_sent", (message: Message) => {
      console.log(`✉️ User ${userNum} SENT:`, JSON.stringify(message, null, 2));
      if (userNum === 1) {
        setUser1((prev) => ({
          ...prev,
          messages: [...prev.messages, message],
          userId: message.sender.id,
        }));
      } else {
        setUser2((prev) => ({
          ...prev,
          messages: [...prev.messages, message],
          userId: message.sender.id,
        }));
      }
      fetchChats(userNum, token);
    });

    socket.on("error", (error) => {
      console.error(`❌ User ${userNum} error:`, error);
      alert(`User ${userNum} Error: ${error.message}`);
    });

    if (userNum === 1) {
      setUser1((prev) => ({ ...prev, socket }));
    } else {
      setUser2((prev) => ({ ...prev, socket }));
    }
  };

  const disconnect = (userNum: 1 | 2) => {
    if (userNum === 1 && user1.socket) {
      user1.socket.close();
      setUser1({
        socket: null,
        userId: "",
        messages: [],
        isConnected: false,
        chats: [],
        selectedChatId: null,
      });
      setJwt1("");
    } else if (userNum === 2 && user2.socket) {
      user2.socket.close();
      setUser2({
        socket: null,
        userId: "",
        messages: [],
        isConnected: false,
        chats: [],
        selectedChatId: null,
      });
      setJwt2("");
    }
  };

  const startPrivateChat = async (
    userNum: 1 | 2,
    otherUserId: string,
    token: string
  ) => {
    try {
      const response = await fetch("http://localhost:5056/chat/private", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ otherUserId }),
      });

      if (response.ok) {
        const chat = await response.json();
        console.log(`💬 User ${userNum} started/opened chat:`, chat);
        fetchChats(userNum, token);
        return chat;
      } else {
        const error = await response.json();
        console.error(`Failed to start chat:`, error);
        alert(`Failed to start chat: ${error.message || "Unknown error"}`);
        return null;
      }
    } catch (error) {
      console.error(`Error starting chat:`, error);
      alert(`Error starting chat: ${error}`);
      return null;
    }
  };

  const sendMessage = async (userNum: 1 | 2) => {
    const currentUser = userNum === 1 ? user1 : user2;
    const otherUser = userNum === 1 ? user2 : user1;
    const message = userNum === 1 ? input1 : input2;
    const mediaUrl = userNum === 1 ? mediaUrl1 : mediaUrl2;
    const mediaType = userNum === 1 ? mediaType1 : mediaType2;
    const token = userNum === 1 ? jwt1 : jwt2;

    if (!currentUser.socket) {
      alert("Please connect first");
      return;
    }

    // Allow sending even if other user is not connected
    // The backend will handle the message delivery
    if (!message.trim() && !mediaUrl.trim()) {
      alert("Please enter a message or media URL");
      return;
    }

    // If we have messages already, we can get receiverId from them
    let receiverId = otherUser.userId;

    // If other user is not connected, try to get receiverId from existing messages
    if (!receiverId && currentUser.messages.length > 0) {
      const lastMsg = currentUser.messages[currentUser.messages.length - 1];
      receiverId =
        lastMsg.sender.id === currentUser.userId
          ? lastMsg.receiver?.id || ""
          : lastMsg.sender.id;
    }

    // If still no receiverId, check from chats
    if (!receiverId && currentUser.chats.length > 0) {
      const firstChat = currentUser.chats[0];
      const otherParticipant = firstChat.participants.find(
        (p) => p.userId !== currentUser.userId
      );
      receiverId = otherParticipant?.userId || "";
    }

    if (!receiverId) {
      alert(
        "Cannot determine receiver. Please ensure both users are connected first to establish a conversation."
      );
      return;
    }

    // Start/ensure chat exists before sending
    await startPrivateChat(userNum, receiverId, token);

    const payload = {
      receiverId: receiverId,
      content: message.trim() || "Shared media",
      mediaUrl: mediaUrl.trim() || null,
      mediaType: mediaUrl.trim() ? mediaType : null,
    };

    console.log(
      `📤 User ${userNum} sending:`,
      JSON.stringify(payload, null, 2)
    );
    currentUser.socket.emit("chat:message_send", payload);

    if (userNum === 1) {
      setInput1("");
      setMediaUrl1("");
      setShowMediaInput1(false);
    } else {
      setInput2("");
      setMediaUrl2("");
      setShowMediaInput2(false);
    }
  };

  const renderMediaPreview = (msg: Message) => {
    if (!msg.mediaUrl) return null;

    switch (msg.mediaType) {
      case "IMAGE":
        return (
          <img
            src={msg.mediaUrl}
            alt="Shared image"
            className="mt-2 rounded-lg max-w-full h-auto max-h-48 object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        );
      case "VIDEO":
        return (
          <a
            href={msg.mediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-2 text-xs underline"
          >
            <Video className="w-4 h-4" />
            Watch Video
          </a>
        );
      case "FILE":
        return (
          <a
            href={msg.mediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-2 text-xs underline"
          >
            <FileText className="w-4 h-4" />
            View File
          </a>
        );
      default:
        return (
          <a
            href={msg.mediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 text-xs underline"
          >
            View Media
          </a>
        );
    }
  };

  const renderChatWindow = (
    userNum: 1 | 2,
    user: UserChat,
    jwt: string,
    setJwt: (val: string) => void,
    input: string,
    setInput: (val: string) => void,
    mediaUrl: string,
    setMediaUrl: (val: string) => void,
    mediaType: string,
    setMediaType: (val: string) => void,
    showMediaInput: boolean,
    setShowMediaInput: (val: boolean) => void,
    messagesEndRef: React.RefObject<HTMLDivElement | null>
  ) => {
    const bgColor =
      userNum === 1
        ? "from-blue-600 to-indigo-600"
        : "from-purple-600 to-pink-600";

    return (
      <div className="flex-1 bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className={`bg-gradient-to-r ${bgColor} p-4 text-white`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">User {userNum}</h2>
                <div className="flex items-center gap-2 text-sm">
                  {user.isConnected ? (
                    <>
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                      <span>Connected</span>
                    </>
                  ) : (
                    <>
                      <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                      <span>Disconnected</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            {user.isConnected && (
              <button
                onClick={() => disconnect(userNum)}
                className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {!user.isConnected ? (
          <div className="p-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              JWT Token for User {userNum}
            </label>
            <textarea
              value={jwt}
              onChange={(e) => setJwt(e.target.value)}
              placeholder="Paste JWT token..."
              className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all resize-none text-sm"
              rows={3}
            />
            <button
              onClick={() => connectUser(userNum, jwt)}
              className={`w-full mt-3 bg-gradient-to-r ${bgColor} text-white py-3 rounded-lg font-semibold hover:opacity-90 transition-all shadow-lg`}
            >
              Connect User {userNum}
            </button>
          </div>
        ) : (
          <div className="flex h-[550px]">
            {/* Chat List Sidebar */}
            <div className="w-64 border-r border-gray-200 overflow-hidden flex flex-col">
              <div className="p-3 bg-gray-50 border-b border-gray-200">
                <h3 className="font-semibold text-gray-800 text-sm flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Conversations
                </h3>
              </div>

              {/* Start New Chat Section */}
              {user.chats.length === 0 && (
                <div className="p-3 bg-blue-50 border-b border-blue-200">
                  <p className="text-xs text-blue-800 mb-2 font-semibold">
                    💡 First time chatting?
                  </p>
                  <p className="text-xs text-blue-700">
                    Connect both users, then send your first message to start
                    the conversation!
                  </p>
                </div>
              )}

              <div className="overflow-y-auto flex-1">
                {user.chats.length === 0 ? (
                  <div className="p-4 text-center text-gray-400 text-sm">
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No chats yet</p>
                    <p className="text-xs mt-1">Send a message to start</p>
                  </div>
                ) : (
                  user.chats.map((chat) => {
                    const otherUser = chat.participants.find(
                      (p) => p.userId !== user.userId
                    );
                    const lastMessage = chat.messages[0];

                    return (
                      <div
                        key={chat.id}
                        onClick={() => fetchMessages(userNum, jwt, chat.id)}
                        className={`p-3 border-b border-gray-100 cursor-pointer hover:bg-blue-50 transition-colors ${
                          user.selectedChatId === chat.id ? "bg-blue-100" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                            {otherUser?.user.profile?.name?.[0] || "?"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-gray-800 truncate text-sm">
                              {otherUser?.user.profile?.name || "Unknown"}
                            </div>
                            {lastMessage && (
                              <div className="text-xs text-gray-500 truncate">
                                {lastMessage.content}
                              </div>
                            )}
                          </div>
                          {chat.unread > 0 && (
                            <div className="bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                              {chat.unread}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col">
              <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
                {user.messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-400">
                    <div className="text-center">
                      <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No messages yet</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {user.messages.map((msg) => {
                      const isMine = msg.sender.id === user.userId;
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${
                            isMine ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[70%] px-3 py-2 rounded-2xl shadow-sm ${
                              isMine
                                ? `bg-gradient-to-r ${bgColor} text-white`
                                : "bg-white text-gray-800 border border-gray-200"
                            }`}
                          >
                            <div className="text-xs opacity-75 mb-1">
                              {msg.sender.profile?.name || msg.sender.email}
                            </div>
                            <div className="break-words text-sm">
                              {msg.content}
                            </div>
                            {renderMediaPreview(msg)}
                            <div className="text-xs opacity-75 mt-1 text-right">
                              {new Date(msg.createdAt).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Input Area */}
              <div className="p-3 bg-white border-t border-gray-200">
                {showMediaInput && (
                  <div className="mb-2 p-2 bg-gray-50 rounded-lg">
                    <div className="flex gap-2 mb-2">
                      <select
                        value={mediaType}
                        onChange={(e) => setMediaType(e.target.value)}
                        className="px-2 py-1 border border-gray-300 rounded text-sm"
                      >
                        <option value="IMAGE">Image</option>
                        <option value="VIDEO">Video</option>
                        <option value="FILE">File</option>
                        <option value="AUDIO">Audio</option>
                      </select>
                      <input
                        type="text"
                        value={mediaUrl}
                        onChange={(e) => setMediaUrl(e.target.value)}
                        placeholder="Media URL..."
                        className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                      />
                      <button
                        onClick={() => setShowMediaInput(false)}
                        className="px-2 py-1 text-gray-500 hover:text-gray-700"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowMediaInput(!showMediaInput)}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <Image className="w-5 h-5 text-gray-600" />
                  </button>
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) =>
                      e.key === "Enter" && sendMessage(userNum)
                    }
                    placeholder="Type message..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-sm"
                  />
                  <button
                    onClick={() => sendMessage(userNum)}
                    className={`px-4 py-2 bg-gradient-to-r ${bgColor} text-white rounded-lg hover:opacity-90 transition-all shadow-lg flex items-center gap-2`}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-gray-800 flex items-center justify-center gap-3">
            <MessageCircle className="w-10 h-10 text-blue-600" />
            Real-World Chat System Test
          </h1>
          <p className="text-gray-600 mt-2">
            Full-featured chat with conversations, media support & real-time
            sync
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {renderChatWindow(
            1,
            user1,
            jwt1,
            setJwt1,
            input1,
            setInput1,
            mediaUrl1,
            setMediaUrl1,
            mediaType1,
            setMediaType1,
            showMediaInput1,
            setShowMediaInput1,
            messages1EndRef
          )}
          {renderChatWindow(
            2,
            user2,
            jwt2,
            setJwt2,
            input2,
            setInput2,
            mediaUrl2,
            setMediaUrl2,
            mediaType2,
            setMediaType2,
            showMediaInput2,
            setShowMediaInput2,
            messages2EndRef
          )}
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            📖 How to Use
          </h2>
          <div className="space-y-3 text-sm text-gray-700">
            <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
              <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center font-bold flex-shrink-0 text-xs">
                1
              </div>
              <div>
                <p className="font-semibold text-blue-900">
                  Connect Both Users
                </p>
                <p className="text-blue-700 mt-1">
                  Paste JWT tokens for User 1 and User 2, then click "Connect"
                  buttons
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-purple-50 rounded-lg">
              <div className="bg-purple-500 text-white rounded-full w-6 h-6 flex items-center justify-center font-bold flex-shrink-0 text-xs">
                2
              </div>
              <div>
                <p className="font-semibold text-purple-900">Start Chatting</p>
                <p className="text-purple-700 mt-1">
                  Type a message from either user and click Send. The chat will
                  be created automatically!
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
              <div className="bg-green-500 text-white rounded-full w-6 h-6 flex items-center justify-center font-bold flex-shrink-0 text-xs">
                3
              </div>
              <div>
                <p className="font-semibold text-green-900">
                  Real-time Updates
                </p>
                <p className="text-green-700 mt-1">
                  Messages appear instantly on both sides. Chat list updates
                  automatically with each message!
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 p-4 bg-yellow-50 border-2 border-yellow-300 rounded-lg">
            <p className="text-sm text-yellow-900 font-semibold mb-2">
              ⚠️ Important: Starting Your First Chat
            </p>
            <ul className="text-sm text-yellow-800 space-y-1 list-disc list-inside">
              <li>
                <strong>Connect BOTH users first</strong> - This establishes
                their user IDs
              </li>
              <li>
                <strong>Send first message</strong> - Type and send from User 1
                to User 2 (or vice versa)
              </li>
              <li>
                <strong>Chat auto-creates</strong> - The system creates the
                conversation automatically
              </li>
              <li>
                <strong>Continue normally</strong> - After first message, both
                users can chat freely!
              </li>
            </ul>
          </div>

          <div className="mt-4 p-4 bg-green-50 border-2 border-green-300 rounded-lg">
            <p className="text-sm text-green-900 font-semibold mb-2">
              ✅ Already Have Conversations?
            </p>
            <p className="text-sm text-green-800">
              If you've chatted before, just connect and your chat list will
              load automatically. Click any conversation to continue chatting,
              even if the other user is offline!
            </p>
          </div>

          <div className="mt-4">
            <h3 className="font-semibold text-gray-800 mb-2">🚀 Features</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-blue-900 text-sm mb-1">
                  💬 Auto Chat Creation
                </h4>
                <p className="text-blue-700 text-xs">
                  First message automatically creates the chat
                </p>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg">
                <h4 className="font-semibold text-purple-900 text-sm mb-1">
                  📎 Media Support
                </h4>
                <p className="text-purple-700 text-xs">
                  Share images, videos, files & audio
                </p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <h4 className="font-semibold text-green-900 text-sm mb-1">
                  ⚡ Real-time Sync
                </h4>
                <p className="text-green-700 text-xs">
                  Instant message delivery via WebSocket
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
