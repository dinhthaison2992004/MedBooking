// Test page để debug
import React from 'react'

const Test = () => {
  console.log('🧪 Test page rendering...')
  
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1 style={{ color: 'green' }}>✅ Test Page Working!</h1>
      <p>If you can see this, React is working correctly.</p>
      <p><strong>Current URL:</strong> {window.location.href}</p>
      <p><strong>Timestamp:</strong> {new Date().toLocaleString()}</p>
      
      <div style={{ marginTop: '20px', padding: '10px', background: '#f0f0f0', borderRadius: '5px' }}>
        <h3>Debug Info:</h3>
        <ul>
          <li>React: ✅ Working</li>
          <li>Router: ✅ Working</li>
          <li>CSS: ✅ Working</li>
          <li>JavaScript: ✅ Working</li>
        </ul>
      </div>
      
      <button 
        onClick={() => {
          console.log('🔘 Test button clicked!')
          alert('Test button works!')
        }}
        style={{
          marginTop: '20px',
          padding: '10px 20px',
          background: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer'
        }}
      >
        Test Button
      </button>
    </div>
  )
}

export default Test




