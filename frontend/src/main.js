import './style.css'

document.querySelector('#app').innerHTML = `
  <div class="app">
    <header>
      <h1>🤖 AI Study Assistant</h1>
      <p>Upload your study material and learn smarter with AI</p>
    </header>

    <main>
      <section class="upload-card">
        <h2>📄 Upload Study Material</h2>

        <input type="file" id="pdfFile" accept=".pdf">

        <button id="uploadBtn">
          Upload PDF
        </button>

        <p id="uploadStatus"></p>
      </section>

      <section class="question-card">
        <h2>💬 Ask a Question</h2>

        <textarea
          id="question"
          placeholder="Ask something about your study material..."
        ></textarea>

        <button id="askBtn">
          🤖 Ask AI
        </button>

        <div id="answer">
          <p>Your AI answer will appear here.</p>
        </div>
      </section>

      <section class="features">
        <h2>📚 Study Tools</h2>

        <div class="feature-grid">
          <button>📝 Generate Exam Answer</button>
          <button>❓ Generate MCQs</button>
          <button>📖 Summarize Chapter</button>
          <button>🎤 Generate Viva Questions</button>
        </div>
      </section>
    </main>
  </div>
`

const uploadBtn = document.querySelector('#uploadBtn')
const pdfFile = document.querySelector('#pdfFile')
const uploadStatus = document.querySelector('#uploadStatus')

 uploadBtn.addEventListener('click', async () => {
  const file = pdfFile.files[0]

  if (!file) {
    uploadStatus.textContent = 'Please select a PDF first.'
    return
  }

  const formData = new FormData()
  formData.append('pdf', file)

  uploadStatus.textContent = '⏳ Uploading PDF...'
  uploadBtn.disabled = true

  try {
    const response = await fetch('http://localhost:5000/upload', {
      method: 'POST',
      body: formData
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Upload failed.')
    }

    uploadStatus.textContent =
      `✅ ${data.fileName} uploaded successfully (${data.pages} pages).`

  } catch (error) {
    uploadStatus.textContent = `❌ ${error.message}`
  } finally {
    uploadBtn.disabled = false
  }
})
const askBtn = document.querySelector('#askBtn')
const question = document.querySelector('#question')
const answer = document.querySelector('#answer')

askBtn.addEventListener('click', async () => {
  const text = question.value.trim()

  if (!text) {
    answer.innerHTML = '<p>Please enter a question.</p>'
    return
  }

  answer.innerHTML = '<p>⏳ Thinking...</p>'

  try {
    const response = await fetch('http://localhost:5000/ask', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ question: text })
    })

    const data = await response.json()

    answer.innerHTML = `<p>${data.answer || 'No answer received.'}</p>`
  } catch (error) {
    answer.innerHTML =
      '<p>❌ Could not connect to the backend.</p>'
  }
})