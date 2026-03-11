import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import { Send, User, Clock, CheckCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const ENDPOINT = "http://localhost:5000";

const StaffChat = () => {
    const [socket, setSocket] = useState(null);
    const [conversations, setConversations] = useState([]);
    const [selectedSession, setSelectedSession] = useState(null);
    const [messages, setMessages] = useState([]);
    const [currentMessage, setCurrentMessage] = useState("");
    const messagesEndRef = useRef(null);
    const { user } = useAuth(); // Assuming useAuth gives current staff info

    // Connect to Socket
    useEffect(() => {
        const newSocket = io(ENDPOINT, {
            reconnectionAttempts: 5
        });
        setSocket(newSocket);

        newSocket.on('connect', () => {
            console.log("Staff connected to socket");
            newSocket.emit('join_staff_room');
        });

        // Listen for ANY message to update conversation list or current chat
        newSocket.on('receive_message', (message) => {
            console.log("Receive message:", message);

            // Update messages if looking at this session
            if (selectedSession && message.sessionId === selectedSession) {
                setMessages((prev) => [...prev, message]);
            }

            // Update conversation list logic could be more complex (move to top, update preview)
            fetchConversations();
        });

        return () => newSocket.close();

        return () => newSocket.close();
    }, []); // Only run once on mount

    // Fetch conversation list
    const fetchConversations = async () => {
        try {
            const response = await axios.get(`${ENDPOINT}/api/chat/conversations`);
            setConversations(response.data);
        } catch (error) {
            console.error("Error fetching conversations:", error);
        }
    };

    useEffect(() => {
        fetchConversations();
        // Poll every 30s to be safe or rely on socket
        const interval = setInterval(fetchConversations, 30000);
        return () => clearInterval(interval);
    }, []);

    // Load messages when a session is selected
    useEffect(() => {
        if (selectedSession) {
            const loadHistory = async () => {
                try {
                    const response = await axios.get(`${ENDPOINT}/api/chat/history?sessionId=${selectedSession}`);
                    setMessages(response.data);

                    // Mark as read immediately when opening
                    await axios.post(`${ENDPOINT}/api/chat/read`, { sessionId: selectedSession });
                    fetchConversations(); // Refresh list to clear badge
                } catch (error) {
                    console.error("Error loading history:", error);
                }
            };
            loadHistory();
        }
    }, [selectedSession]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = async () => {
        if (currentMessage.trim() && socket && selectedSession) {
            const messageData = {
                senderId: user?.id || 1, // Fallback ID
                senderRole: 'staff',
                message: currentMessage,
                sessionId: selectedSession,
                type: 'text',
                createdAt: new Date()
            };

            await socket.emit('send_message', messageData);
            setMessages((prev) => [...prev, messageData]);
            setCurrentMessage("");
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    };

    return (
        <div className="flex h-[calc(100vh-64px)] bg-gray-100">
            {/* Sidebar - Conversation List */}
            <div className="w-1/3 bg-white border-r border-gray-200 flex flex-col">
                <div className="p-4 border-b border-gray-200">
                    <h2 className="text-xl font-bold text-gray-800">Cần hỗ trợ</h2>
                    <p className="text-sm text-gray-500">Danh sách tin nhắn từ khách hàng</p>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {conversations.length === 0 ? (
                        <div className="p-4 text-center text-gray-500">Chưa có tin nhắn nào</div>
                    ) : (
                        conversations.map((conv) => (
                            <div
                                key={conv.sessionId}
                                onClick={() => setSelectedSession(conv.sessionId)}
                                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${selectedSession === conv.sessionId ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''}`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <h3 className="font-semibold text-gray-700 truncate w-2/3 flex items-center gap-2">
                                        {conv.userName}
                                        {conv.unreadCount > 0 && (
                                            <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                                                {conv.unreadCount}
                                            </span>
                                        )}
                                    </h3>
                                    <span className="text-xs text-gray-400">
                                        {conv.lastMessageTime ? new Date(conv.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                    </span>
                                </div>
                                <p className={`text-sm truncate ${conv.unreadCount > 0 ? 'font-semibold text-gray-800' : 'text-gray-500'}`}>{conv.lastMessage}</p>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col bg-gray-50">
                {selectedSession ? (
                    <>
                        {/* Header */}
                        <div className="bg-white p-4 border-b border-gray-200 shadow-sm flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                    <User className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="font-bold text-gray-800">
                                        Khách hàng: {conversations.find(c => c.sessionId === selectedSession)?.userName || selectedSession}
                                    </h2>
                                    <div className="flex items-center gap-1 text-xs text-green-500">
                                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                        Online
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {messages.map((msg, index) => {
                                const isStaff = msg.senderRole === 'staff';
                                return (
                                    <div key={index} className={`flex ${isStaff ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[70%] p-3 rounded-2xl shadow-sm ${isStaff ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none'}`}>
                                            <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                                            <div className={`text-[10px] mt-1 text-right ${isStaff ? 'text-blue-100' : 'text-gray-400'}`}>
                                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input */}
                        <div className="bg-white p-4 border-t border-gray-200">
                            <div className="flex items-center gap-2 bg-gray-100 rounded-full px-4 py-2">
                                <input
                                    type="text"
                                    placeholder="Nhập tin nhắn..."
                                    className="flex-1 bg-transparent outline-none text-gray-700"
                                    value={currentMessage}
                                    onChange={(e) => setCurrentMessage(e.target.value)}
                                    onKeyPress={handleKeyPress}
                                />
                                <button
                                    onClick={sendMessage}
                                    className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors shadow-md"
                                >
                                    <Send className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center">
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <User className="w-12 h-12 text-gray-300" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Chưa chọn đoạn hội thoại</h3>
                        <p>Vui lòng chọn một khách hàng từ danh sách bên trái để bắt đầu hỗ trợ.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StaffChat;
