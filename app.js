import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, collection, addDoc, getDocs,
  deleteDoc, doc, query, where, orderBy
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDB9DhIcgBpEqI1VZMrDjxf-RwAwQew6iI",
  authDomain: "smart-expense-tracker-d1ac7.firebaseapp.com",
  projectId: "smart-expense-tracker-d1ac7",
  storageBucket: "smart-expense-tracker-d1ac7.firebasestorage.app",
  messagingSenderId: "135250379543",
  appId: "1:135250379543:web:892b4c098caecaf44aad52c"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

document.body.innerHTML = `
<main style="max-width:600px;margin:30px auto;padding:20px;font-family:Arial">
<h1>💰 Smart Expense Tracker</h1>
<section id="login">
<h2>Welcome</h2>
<input id="email" type="email" placeholder="Email" style="padding:12px;width:90%;margin:8px">
<input id="password" type="password" placeholder="Password" style="padding:12px;width:90%;margin:8px">
<button id="register">Register</button>
<button id="signin">Login</button>
<p id="message"></p>
</section>
<section id="dashboard" hidden>
<h2>Your Expenses</h2>
<input id="title" placeholder="Expense name" style="padding:10px">
<input id="amount" type="number" placeholder="Amount" style="padding:10px">
<select id="category">
<option>Food</option><option>Travel</option>
<option>Shopping</option><option>Other</option>
</select>
<button id="add">Add Expense</button>
<h3>Total: ₹<span id="total">0</span></h3>
<ul id="expenses"></ul>
<button id="logout">Logout</button>
</section>
</main>`;

const $ = id => document.getElementById(id);
let currentUser = null;

$("register").onclick = async () => {
  try {
    await createUserWithEmailAndPassword(
      auth, $("email").value, $("password").value
    );
    $("message").textContent = "Registration successful!";
  } catch (e) { $("message").textContent = e.message; }
};

$("signin").onclick = async () => {
  try {
    await signInWithEmailAndPassword(
      auth, $("email").value, $("password").value
    );
  } catch (e) { $("message").textContent = e.message; }
};

$("logout").onclick = () => signOut(auth);

onAuthStateChanged(auth, async user => {
  currentUser = user;
  $("login").hidden = !!user;
  $("dashboard").hidden = !user;
  if (user) await loadExpenses();
});

async function loadExpenses() {
  const q = query(
    collection(db, "expenses"),
    where("userId", "==", currentUser.uid)
  );
  const snapshot = await getDocs(q);
  $("expenses").innerHTML = "";
  let total = 0;

  snapshot.forEach(item => {
    const data = item.data();
    total += data.amount;
    const li = document.createElement("li");
    li.textContent = `${data.title} - ₹${data.amount} (${data.category}) `;
    const btn = document.createElement("button");
    btn.textContent = "Delete";
    btn.onclick = async () => {
      await deleteDoc(doc(db, "expenses", item.id));
      loadExpenses();
    };
    li.appendChild(btn);
    $("expenses").appendChild(li);
  });
  $("total").textContent = total;
}

$("add").onclick = async () => {
  const title = $("title").value.trim();
  const amount = Number($("amount").value);
  if (!title || !Number.isFinite(amount) || amount <= 0) {
    alert("Enter a valid name and amount");
    return;
  }
  try {
    await addDoc(collection(db, "expenses"), {
      title, amount, category: $("category").value,
      userId: currentUser.uid, createdAt: Date.now()
    });
    $("title").value = "";
    $("amount").value = "";
    await loadExpenses();
  } catch (e) { alert(e.message); }
};
