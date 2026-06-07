import React, { useState, useEffect } from 'react';

function App() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [currentDraft, setCurrentDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8000/api/tickets");
      const data = await res.json();
      setTickets(data);
    } catch (err) {
      showNotification("Error connecting to backend API.");
    }
  };

  const showNotification = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const selectTicket = (ticket) => {
    setSelectedTicket(ticket);
    setCurrentDraft(ticket.ai_draft || "");
  };

  const generateAIDraft = async (id) => {
    setLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/generate-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_id: id })
      });
      const data = await res.json();
      setCurrentDraft(data.ai_draft);
      showNotification("AI Draft generated successfully! Please review or edit below.");
      fetchTickets();
    } catch (err) {
      showNotification("Failed to generate AI response.");
    } finally {
      setLoading(false);
    }
  };

  const submitApproval = async (id) => {
    if (!currentDraft.trim()) {
      showNotification("Draft text cannot be empty before sending.");
      return;
    }
    try {
      const res = await fetch("http://127.0.0.1:8000/api/approve-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_id: id, approved_text: currentDraft })
      });
      const data = await res.json();
      showNotification(data.message);
      setSelectedTicket(null);
      setCurrentDraft("");
      fetchTickets();
    } catch (err) {
      showNotification("Failed to execute ticket sending transaction.");
    }
  };

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', padding: '24px', backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      <header style={{ borderBottom: '2px solid #dee2e6', paddingBottom: '12px', marginBottom: '24px' }}>
        <h1 style={{ color: '#212529', margin: 0 }}>SupportAgent AI Copilot Dashboard</h1>
        <p style={{ color: '#6c757d', margin: '4px 0 0 0' }}>Human-in-the-loop validation console for repetitive user tickets.</p>
      </header>

      {toast && <div style={{ background: '#343a40', color: '#fff', padding: '12px', borderRadius: '4px', marginBottom: '16px', fontWeight: 'bold' }}>{toast}</div>}

      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Left Hand: Ticket Work List */}
        <div style={{ flex: 1, background: '#fff', padding: '16px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          <h2 style={{ fontSize: '18px', marginTop: 0 }}>Incoming Queue</h2>
          {tickets.map(ticket => (
            <div 
              key={ticket.id} 
              onClick={() => selectTicket(ticket)}
              style={{
                padding: '14px',
                border: selectedTicket?.id === ticket.id ? '2px solid #0d6efd' : '1px solid #dee2e6',
                borderRadius: '6px',
                marginBottom: '12px',
                cursor: 'pointer',
                backgroundColor: ticket.status === 'Approved & Sent' ? '#e2f0d9' : '#fff'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                <span>{ticket.customer_name}</span>
                <span style={{ fontSize: '12px', padding: '2px 6px', borderRadius: '4px', background: '#e9ecef' }}>{ticket.category}</span>
              </div>
              <p style={{ margin: '8px 0', color: '#495057', fontSize: '14px' }}>"{ticket.message}"</p>
              <div style={{ fontSize: '12px', color: '#6c757d' }}>Status: <strong>{ticket.status}</strong></div>
            </div>
          ))}
        </div>

        {/* Right Hand: Human Control Workstation */}
        <div style={{ flex: 1.5, background: '#fff', padding: '16px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          {selectedTicket ? (
            <div>
              <h2 style={{ fontSize: '18px', marginTop: 0 }}>Review Workstation: Ticket #{selectedTicket.id}</h2>
              <div style={{ background: '#f1f3f5', padding: '12px', borderRadius: '6px', marginBottom: '16px' }}>
                <strong>Customer Raw Text:</strong>
                <p style={{ margin: '6px 0 0 0', italic: 'true', color: '#212529' }}>"{selectedTicket.message}"</p>
              </div>

              {selectedTicket.status !== 'Approved & Sent' && (
                <button 
                  onClick={() => generateAIDraft(selectedTicket.id)} 
                  disabled={loading}
                  style={{ background: '#0d6efd', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', marginBottom: '16px' }}
                >
                  {loading ? "Analyzing Context & Drafting..." : "🤖 Generate AI Co-Pilot Draft"}
                </button>
              )}

              <div style={{ marginTop: '12px' }}>
                <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Editable AI Output Suggestion:</label>
                <textarea 
                  rows="8" 
                  value={currentDraft}
                  onChange={(e) => setCurrentDraft(e.target.value)}
                  disabled={selectedTicket.status === 'Approved & Sent'}
                  style={{ width: '100%', padding: '12px', borderRadius: '4px', border: '1px solid #ced4da', boxSizing: 'border-box', fontFamily: 'monospace' }}
                  placeholder="The AI suggestion draft will render here. You retain complete authority to add, delete, or rewrite this text before execution."
                />
              </div>

              {selectedTicket.status !== 'Approved & Sent' && (
                <div style={{ marginTop: '16px', display: 'flex', gap: '12px' }}>
                  <button 
                    onClick={() => submitApproval(selectedTicket.id)}
                    style={{ background: '#198754', color: '#fff', border: 'none', padding: '12px 24px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                  >
                    ✅ Validate, Approve & Send Response
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: '#6c757d', paddingTop: '60px' }}>
              <h3>No Ticket Selected</h3>
              <p>Pick an active ticket item from the left tracking panel to initiate AI workspace generation.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;