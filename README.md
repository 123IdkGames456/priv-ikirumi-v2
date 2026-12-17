# Ikirumi Space

A responsive personal file-space prototype built with React, Vite and Lucide icons. It is designed to feel calm and welcoming on both desktop and phone.

## Start locally

1. Install Node.js (version 18 or newer).
2. In this repository, run:

   \`\`\`bash
   npm install
   npm run dev
   \`\`\`

3. Open the local URL printed by Vite.

To create a production build:

\`\`\`bash
npm run build
npm run preview
\`\`\`

## What is included

- A four-digit welcome screen and a personalised workspace greeting.
- Overview, All files, Starred and Trash views.
- Folders, nested folders, rename and remove actions.
- Focus tabs: Images & inspiration, Documents & notes, Projects & collections, and Everything & mixed files.
- Tabs are shortcuts to folders. Removing a tab does not delete its folder.
- Focus-aware layouts, with a visual gallery for images and a readable list for documents.
- Browser-local file uploads, downloads, previews and metadata.
- A small organizing assistant that can sort loose files into folders.
- Responsive desktop and mobile navigation, with reduced-motion support.

## Important: prototype privacy and storage limits

This is a front-end prototype, not a secure private cloud drive yet.

- The access code is checked in browser JavaScript. Anyone who can inspect the deployed app can discover or bypass that check. Do not use it to protect sensitive files.
- The repository was public when this project was created. A client-side passcode does not make a public repository or a deployed app private.
- Uploaded file contents are stored in IndexedDB on the current browser/device. Folder and file metadata are stored in that browser's local storage. They do not sync between devices and clearing browser data can remove them.
- The assistant's tidy action is local logic, not a connected AI model.

For real privacy and cross-device sync, connect server-side authentication, a database for workspace metadata, and private object storage for file contents. Keep secrets and access checks on the server, never in the client bundle.

## Project structure

- \`src/App.jsx\` — workspace UI, folder/tab behavior, local file persistence and assistant actions.
- \`src/styles.css\` — visual system, animations and responsive layouts.
- \`src/main.jsx\` — React entry point.
- \`vite.config.js\` — Vite configuration.
