# 🕵️ Detective Dobby

Interactive detective & mystery storytelling game built with React and TailwindCSS.  
Guide Detective Dobby through intriguing cases in sci-fi, fantasy, paranormal, and crime genres.

---

## 🚀 Features

- Generate randomized detective cases.
- Interactive storytelling with multiple-choice options.
- Auto Mode for automatic story progression.
- Responsive design for desktop and mobile.
- Animated loading spinners while Dobby analyzes cases.
- Light or dark-themed background gradients with parallax effect.
- Supports multiple story tones: Serious, Witty, Chaotic.

---

## 🎮 How to Play

1. Open the app.
2. Customize the case type and story tone.
3. Click **Generate Cases**.
4. Select a case from the menu.
5. Follow Detective Dobby’s story and choose your next action.
6. Toggle **Auto Mode** to let Dobby continue automatically.
7. Use **New Game** to restart anytime.

---

## ⚙️ Technologies Used

- **React 18** – Frontend framework
- **TailwindCSS** – Styling and responsive UI
- **Next.js API Routes** – Backend API integration (or `/api/dobby` for story generation)
- **Fetch API** – For asynchronous story/case fetching
- **CSS Animations** – Loading spinners and interactive effects

---

## 🖌 Styling

- **Background:** Light linear gradient overlay on case image with subtle parallax effect.
- **Fonts:** Sans-serif for body, bold/serif for headings.
- **Colors:** Yellow highlights for options, neon accents for story cards, subtle gray text for descriptions.

---


---

## ✨ Customization

- **Case Types:** Random, Crime, Paranormal, Sci-Fi
- **Tone Options:** Serious, Witty, Chaotic
- **Number of Choices:** 3–4 per story segment
- **Background Gradients:** Adjustable via `bgStyle` object in `Home` component

---

## 🔧 Installation

```bash
git clone https://github.com/<yourusername>/detective-dobby.git
cd detective-dobby
npm install
npm run dev
