import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA21GQBrHJOmIe6qujfvLO8ekKKVnkFSzA",
  authDomain: "legado-e7a79.firebaseapp.com",
  projectId: "legado-e7a79",
  storageBucket: "legado-e7a79.firebasestorage.app",
  messagingSenderId: "1009850452679",
  appId: "1:1009850452679:web:0b3980d4c8dd3dc9ad4ce2"
};

export const ADMIN_EMAIL = "baisiquic@gmail.com"; // admin general
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
auth.languageCode = "es"; // correos de Firebase en español
