// MPS Learn: online learning centres shared by the web system and the wallet app.
// Both run on the same site, so a learner's registration and progress follow them
// from the web to the app (stored in this browser only, as mock data).

const LEARN_COURSES = [
  { id: "dl", title: "Digital skills for everyday life", icon: "💻", level: "Beginner", hours: 6, fee: 0, partner: "MPC Connect with TEVETA", cat: "Digital",
    lessons: [
      ["Using a smartphone safely", "Set a screen lock, keep apps updated and only install apps from the official store. Never share a PIN or a one-time code, even with someone who says they work for a bank or the post office."],
      ["Email and your digital address", "Your name@surname.mw address works like a postal address and an email in one. Use it on forms instead of a P.O. Box, and check the Registered folder for letters from agencies."],
      ["Finding public services online", "Most government services can now be started online through Bomalathu or the Services tab. If you get stuck, any post office learning centre can help you finish the application."] ],
    quiz: [["Who should you share your mobile money PIN with?", ["Nobody", "Post office staff", "A bank agent who calls you"], 0],
           ["What can your name@surname.mw address replace?", ["Your national ID", "A P.O. Box", "Your phone number"], 1],
           ["Where can you get help with an online application?", ["Only in Lilongwe", "At a post office learning centre", "Nowhere"], 1]] },
  { id: "mm", title: "Mobile money and saving safely", icon: "📱", level: "Beginner", hours: 3, fee: 0, partner: "Reserve Bank of Malawi financial literacy (placeholder)", cat: "Money",
    lessons: [
      ["How mobile money works", "Airtel Money and TNM Mpamba hold your money in trust at a bank. Agents, including post offices, swap cash for e-money and back."],
      ["Spotting scams", "Scammers ask you to 'reverse' a payment, send a code, or pay a fee to receive a prize. Hang up and call your provider on its official number."],
      ["Building a savings habit", "Pay yourself first: move a fixed amount into savings on payday. Even MWK 1,000 a week grows into a cushion for emergencies."] ],
    quiz: [["Someone asks you to send them a code to 'reverse' a payment. What do you do?", ["Send the code", "Hang up and call your provider", "Send half the money"], 1],
           ["Who can turn cash into mobile money?", ["Only banks", "Registered agents, including post offices", "Anyone on the street"], 1],
           ["'Pay yourself first' means…", ["Save before you spend", "Borrow first", "Spend first, save what is left"], 0]] },
  { id: "shop", title: "Selling on your district online shop", icon: "🛍️", level: "Beginner", hours: 4, fee: 0, partner: "Malawi Postal Services e-commerce team", cat: "Business",
    lessons: [
      ["Good product photos", "Use daylight, a plain background and show the product from two sides. Post office staff can take photos for you when you register."],
      ["Pricing and delivery", "Include packaging in your price. Delivery is charged to the buyer by district zone; the post office collects the parcel from you."],
      ["Escrow and getting paid", "The buyer's money is held in escrow until they confirm delivery, then it goes to your linked wallet, minus a 3 to 5% commission."] ],
    quiz: [["When is the seller paid?", ["When the order is placed", "When the buyer confirms delivery", "At the end of the year"], 1],
           ["Who can take product photos for you?", ["Post office staff", "Only professional studios", "Nobody"], 0],
           ["What should your price include?", ["Packaging", "The buyer's transport", "Nothing extra"], 0]] },
  { id: "agri", title: "Agribusiness for smallholder farmers", icon: "🌾", level: "Intermediate", hours: 8, fee: 2500, partner: "Ministry of Agriculture extension (placeholder)", cat: "Agriculture",
    lessons: [
      ["Grading and storing produce", "Dry maize and groundnuts well and store them off the floor to avoid aflatoxin. Graded, clean produce sells for more on the marketplace."],
      ["Selling as a cooperative", "Pooling produce lets a cooperative fill large orders from schools, hospitals and supermarkets that tender on the district marketplace."],
      ["Using farm input vouchers", "Redeem input vouchers at post offices with your national ID; the record helps you qualify for credit later."] ],
    quiz: [["Why store groundnuts off the floor?", ["To avoid aflatoxin", "To make them heavier", "It does not matter"], 0],
           ["Why sell as a cooperative?", ["To fill large orders", "To avoid tax", "To sell less"], 0],
           ["Where can you redeem input vouchers?", ["At post offices with your ID", "Only at the ministry", "Online only"], 0]] },
  { id: "code", title: "Introduction to web development", icon: "🧑🏾‍💻", level: "Intermediate", hours: 20, fee: 5000, partner: "University partner (placeholder)", cat: "Digital",
    lessons: [
      ["How the web works", "A browser asks a server for a page; the server sends HTML, CSS and JavaScript, which the browser turns into what you see."],
      ["Your first HTML page", "HTML describes structure: headings, paragraphs, links and images. Open a text editor, write <h1>Hello Malawi</h1>, save it as index.html and open it."],
      ["Styling with CSS", "CSS sets colours, fonts and layout. Keep pages readable on small phones first, then larger screens."] ],
    quiz: [["What does the server send to the browser?", ["HTML, CSS and JavaScript", "Only pictures", "Electricity"], 0],
           ["Which language describes page structure?", ["CSS", "HTML", "Excel"], 1],
           ["Design for which screens first?", ["Small phones", "Cinema screens", "Printers"], 0]] },
  { id: "msce", title: "MSCE Mathematics revision", icon: "📐", level: "Secondary", hours: 30, fee: 3000, partner: "Ministry of Education ODeL (placeholder)", cat: "School",
    lessons: [
      ["Algebra: solving equations", "Do the same thing to both sides. To solve 3x + 4 = 19, subtract 4 (3x = 15), then divide by 3 (x = 5)."],
      ["Percentages", "To find 15% of MWK 20,000, multiply 20,000 by 0.15 to get MWK 3,000."],
      ["Area and perimeter", "A rectangle 8 m by 5 m has area 40 m² and perimeter 26 m."] ],
    quiz: [["Solve 3x + 4 = 19", ["x = 5", "x = 7", "x = 15"], 0],
           ["What is 15% of MWK 20,000?", ["MWK 1,500", "MWK 3,000", "MWK 300"], 1],
           ["Area of a rectangle 8 m by 5 m?", ["13 m²", "26 m²", "40 m²"], 2]] },
  { id: "eng", title: "English for work and interviews", icon: "🗣️", level: "Beginner", hours: 5, fee: 0, partner: "TEVETA (placeholder)", cat: "Work",
    lessons: [
      ["Introducing yourself", "Say your name, where you are from and what you do in one or two sentences. Practise it aloud."],
      ["Writing a short CV", "List your skills, work and training, newest first. Keep it to one page and use your name@surname.mw address."],
      ["Answering interview questions", "Use a short example: what the situation was, what you did and what happened."] ],
    quiz: [["How long should a first CV be?", ["One page", "Ten pages", "As long as possible"], 0],
           ["Which contact address should go on your CV?", ["Your name@surname.mw address", "Your friend's email", "None"], 0],
           ["A good interview answer uses…", ["A short example", "Only yes or no", "A long story about others"], 0]] },
];

// One learning centre in every district post office that has a hub.
const LEARN_CENTRES = (typeof HUBS !== "undefined" ? HUBS : []).filter((h) => h.status !== "Planned").map((h) => ({
  district: h.district, name: `${h.district} Post Office Learning Centre`, seats: h.learningSeats, status: h.status,
  hours: "Mon to Sat, 08:00 to 17:00", power: h.district === "Likoma" ? "Solar" : "ESCOM + solar backup",
}));

const LEARN = (() => {
  const KEY = "mps-learning-v1";
  let st;
  try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { st = {}; }
  st.learner = st.learner || null; st.enr = st.enr || {}; st.bookings = st.bookings || [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  const course = (id) => LEARN_COURSES.find((c) => c.id === id);
  return {
    get learner() { return st.learner; },
    get bookings() { return st.bookings; },
    course,
    register(p) { st.learner = { ...p, id: "LRN-" + (100000 + Math.floor(Math.random() * 899999)), since: new Date().toLocaleDateString("en-GB") }; save(); return st.learner; },
    enrolled(id) { return st.enr[id] || null; },
    enrol(id) { st.enr[id] = st.enr[id] || { done: [], score: null, cert: null }; save(); return st.enr[id]; },
    complete(id, i) { const e = this.enrol(id); if (!e.done.includes(i)) e.done.push(i); save(); return e; },
    progress(id) { const e = st.enr[id], c = course(id); if (!e) return 0; return Math.round(((e.done.length + (e.cert ? 1 : 0)) / (c.lessons.length + 1)) * 100); },
    submitQuiz(id, answers) {
      const c = course(id), e = this.enrol(id);
      const right = c.quiz.filter((q, i) => +answers[i] === q[2]).length;
      e.score = Math.round((right / c.quiz.length) * 100);
      if (e.score >= 67 && e.done.length === c.lessons.length) e.cert = "CERT-" + id.toUpperCase() + "-" + (10000 + Math.floor(Math.random() * 89999));
      save(); return e;
    },
    book(b) { st.bookings.unshift(b); save(); },
    stats() { const ids = Object.keys(st.enr); return { enrolled: ids.length, certs: ids.filter((i) => st.enr[i].cert).length }; },
    reset() { st = { learner: null, enr: {}, bookings: [] }; save(); },
  };
})();
