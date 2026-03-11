import React, { useState, useEffect, useRef } from 'react'
import { ChevronLeft, Menu, ThumbsUp, Paperclip, Smile, Send, ChevronDown } from 'lucide-react'
import { io } from 'socket.io-client'
import axios from 'axios'
import { useAuth } from '../hooks/useAuth'

const ENDPOINT = "http://localhost:5000"; // Update with your backend URL

const ChatWidget = () => {
    const [isOpen, setIsOpen] = useState(false)
    const [socket, setSocket] = useState(null)
    const [messages, setMessages] = useState([])
    const [currentMessage, setCurrentMessage] = useState("")
    const [sessionId, setSessionId] = useState("")
    const [isStaffOnline, setIsStaffOnline] = useState(false);
    const [faqs, setFaqs] = useState([]); // FAQ State
    const messagesEndRef = useRef(null)
    const { user } = useAuth()

    // Fetch FAQs
    useEffect(() => {
        const fetchFaqs = async () => {
            try {
                console.log("Fetching FAQs...");
                const res = await axios.get(`${ENDPOINT}/api/faqs?publicOnly=true`);
                console.log("FAQs fetched:", res.data);
                setFaqs(res.data);
            } catch (err) {
                console.error("Error fetching FAQs", err);
            }
        };
        fetchFaqs();
    }, []);

    // Track previous user state to detect logout
    const prevUserRef = useRef(user);

    useEffect(() => {
        // If user changed from logged-in (something) to logged-out (null)
        if (prevUserRef.current && !user) {
            console.log("User logged out, resetting chat session...");
            const newGuestId = 'guest_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('chat_session_id', newGuestId);
            setSessionId(newGuestId);
            setMessages([]); // Clear local messages or keep them? Usually clear for privacy

            if (socket) {
                socket.emit('join_chat', newGuestId);
            }
        }
        // Update ref
        prevUserRef.current = user;
    }, [user, socket]);

    useEffect(() => {
        // Generate or retrieve session ID for guest
        // If user is logged in, we might want to keep the session or use a user-specific one?
        // For now, keep logical flow: just ensure storedSessionId is there.
        let storedSessionId = localStorage.getItem('chat_session_id');
        let ownerType = localStorage.getItem('chat_owner_type');

        // FORCE RESET if we are guest BUT the previous session belonged to a 'user'
        // This fixes the issue where guest messages are grouped under the previous user
        if (!user && ownerType === 'user') {
            console.log("Found tainted session from previous user. Generating NEW guest session.");
            storedSessionId = 'guest_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('chat_session_id', storedSessionId);
            localStorage.removeItem('chat_owner_type'); // Reset owner type
        }

        if (!storedSessionId) {
            storedSessionId = 'guest_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('chat_session_id', storedSessionId);
        }
        setSessionId(storedSessionId);

        // Initial message from support if empty
        // ... (rest of logic)
        setMessages((prev) => {
            if (prev.length === 0) {
                return [
                    {
                        senderRole: 'staff',
                        message: 'Xin chào bạn đến với bệnh viện quận Tân Bình. \nBạn cần chúng tôi hỗ trợ điều gì ?',
                        createdAt: new Date()
                    }
                ];
            }
            return prev;
        });

        // Connect to Socket.IO
        const newSocket = io(ENDPOINT, {
            reconnectionAttempts: 5,
            autoConnect: true
        });
        setSocket(newSocket);

        newSocket.on('connect', () => {
            console.log("Connected to socket:", newSocket.id);
            newSocket.emit('join_chat', storedSessionId);
        });

        newSocket.on('receive_message', (message) => {
            setMessages((prev) => [...prev, message]);
        });

        // Listen for staff status
        newSocket.on('staff_status', (data) => {
            console.log("Staff Status Update:", data);
            setIsStaffOnline(data.online);
        });

        newSocket.on('connect_error', (err) => {
            console.error("Socket connection error:", err);
        });

        return () => newSocket.close();
    }, [user]); // Re-run if user status changes (mount or login/logout)

    // ...

    const sendMessage = async () => {
        console.log("Sending message...", { currentMessage, socketConnected: !!socket, sessionId });
        if (currentMessage.trim() && socket && sessionId) {
            const messageData = {
                senderId: user ? user.id : null,
                senderRole: 'user',
                message: currentMessage,
                sessionId: sessionId,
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

    const toggleChat = () => {
        setIsOpen(!isOpen)
    }

    return (
        <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end font-sans">
            {/* Chat Window */}
            {isOpen && (
                <div className="mb-4 w-[350px] bg-gray-100 rounded-lg shadow-2xl overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-300 h-[500px]">
                    {/* Header */}
                    <div className="bg-[#00C35A] p-4 flex items-center justify-between text-white shrink-0">
                        <div className="flex items-center gap-2">
                            <ChevronLeft className="w-6 h-6 cursor-pointer" onClick={() => setIsOpen(false)} />
                            <div className="flex flex-col">
                                <span className="font-bold text-lg">Customer Support</span>
                            </div>
                        </div>
                        <Menu className="w-6 h-6 cursor-pointer" />
                    </div>

                    {/* Body */}
                    <div className="flex-1 bg-gray-50 p-4 overflow-y-auto w-full">
                        <div className="flex flex-col gap-4">
                            {messages.map((msg, index) => (
                                <div key={index} className={`flex flex-col gap-1 ${msg.senderRole === 'user' ? 'items-end' : 'items-start'} mt-2`}>
                                    {msg.senderRole !== 'user' && (
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-6 h-6 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 border border-gray-300">
                                                <img
                                                    src={msg.senderRole === 'bot'
                                                        ? "https://cdn-icons-png.flaticon.com/512/4712/4712035.png"
                                                        : "https://img.freepik.com/free-vector/businessman-character-avatar-isolated_24877-60111.jpg"}
                                                    alt={msg.senderRole}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <span className="text-gray-500 text-xs">
                                                {msg.senderRole === 'bot' ? 'Trợ lý ảo' : 'Customer Support'}
                                            </span>
                                        </div>
                                    )}

                                    <div className={`${msg.senderRole === 'user' ? 'bg-[#00C35A] text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'} p-3 rounded-xl max-w-[85%] shadow-sm`}>
                                        <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                                    </div>
                                    <span className="text-[10px] text-gray-400 px-1">
                                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                            ))}

                            {/* FAQ Bot Message - Show at the bottom if Offline */}
                            {faqs.length > 0 && !isStaffOnline && (
                                <div className="flex flex-col gap-1 items-start mt-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div className="flex items-center gap-2 mb-1">
                                        <div className="w-6 h-6 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 border border-gray-300">
                                            <img
                                                src="https://cdn-icons-png.flaticon.com/512/4712/4712035.png"
                                                alt="Bot"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <span className="text-gray-500 text-xs">Trợ lý ảo</span>
                                    </div>
                                    <div className="bg-white text-gray-800 border border-gray-200 rounded-xl rounded-bl-none p-3 max-w-[85%] shadow-sm">
                                        <p className="text-sm mb-2 font-medium text-gray-600">
                                            Hiện chưa có nhân viên trực. Bạn có thể chọn các câu hỏi dưới đây:
                                        </p>
                                        <div className="flex flex-col gap-2">
                                            {faqs.map(faq => (
                                                <button
                                                    key={faq.id}
                                                    onClick={() => {
                                                        if (socket && sessionId) {
                                                            const messageData = {
                                                                senderId: user ? user.id : null,
                                                                senderRole: 'user',
                                                                message: faq.question,
                                                                sessionId: sessionId,
                                                                type: 'text',
                                                                createdAt: new Date()
                                                            };
                                                            socket.emit('send_message', messageData);
                                                            setMessages((prev) => [...prev, messageData]);
                                                        }
                                                    }}
                                                    className="text-left px-3 py-2 bg-gray-50 hover:bg-[#00C35A] hover:text-white border border-gray-200 rounded-lg text-sm transition-colors duration-200"
                                                >
                                                    {faq.question}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div ref={messagesEndRef} />
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="bg-white p-3 border-t border-gray-100 shrink-0">
                        <div className="bg-white rounded-full flex items-center gap-2 px-2 py-1 border border-gray-200 focus-within:border-[#00C35A] transition-colors">
                            <input
                                type="text"
                                placeholder="Type here..."
                                className="flex-1 bg-transparent border-none outline-none text-sm text-gray-700 placeholder-gray-400 h-10 px-2"
                                value={currentMessage}
                                onChange={(e) => setCurrentMessage(e.target.value)}
                                onKeyPress={handleKeyPress}
                            />
                            <button
                                onClick={sendMessage}
                                className="p-2 rounded-full hover:bg-gray-100 text-[#00C35A] transition-colors"
                            >
                                <Send className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="text-center mt-2">
                            <a href="#" className="text-[10px] text-gray-400 font-medium hover:underline flex items-center justify-center gap-1">
                                <span className="inline-block w-3 h-3 bg-green-500 rounded-full animate-pulse"></span> Powered by MedBooking
                            </a>
                        </div>
                    </div>
                </div>
            )}

            {/* Button Wrapper */}
            <div
                className="relative cursor-pointer group"
                onClick={toggleChat}
            >

                {/* Text "We Are Here!" - Only show when closed */}
                {!isOpen && (
                    <div className="absolute bottom-16 right-0 w-48 flex flex-col items-end pointer-events-none transition-opacity duration-300">
                        <div className="relative">
                            <span
                                className="font-black text-2xl text-white italic transform -rotate-12 block"
                                style={{
                                    textShadow: '3px 3px 0 #0099ff, -1px -1px 0 #0099ff, 1px -1px 0 #0099ff, -1px 1px 0 #0099ff, 1px 1px 0 #0099ff'
                                }}
                            >
                                We Are Here!
                            </span>
                            <span className="text-4xl absolute -bottom-8 -left-8 transform -rotate-12 animate-pulse">
                                👋
                            </span>
                        </div>
                    </div>
                )}

                {/* Chat Toggle Button */}
                <div className={`bg-[#00C35A] p-4 rounded-full shadow-[0_4px_14px_0_rgba(0,195,90,0.39)] hover:shadow-[0_6px_20px_rgba(0,195,90,0.23)] hover:bg-[#00ad50] transition-all duration-300 flex items-center justify-center w-16 h-16 border-2 border-white ${isOpen ? 'rotate-90' : ''}`}>
                    {isOpen ? (
                        <ChevronDown className="w-8 h-8 text-white" />
                    ) : (
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="w-8 h-8 text-white"
                        >
                            <path fillRule="evenodd" d="M4.804 21.644A6.707 6.707 0 006 21.75a6.721 6.721 0 003.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.633 2.747 6.312L2.04 21.612a.75.75 0 00.741.874.75.75 0 00.523-.213l2.827-2.827l-1.327 1.199z" clipRule="evenodd" />
                        </svg>
                    )}
                </div>
            </div>
        </div>
    )
}

export default ChatWidget
