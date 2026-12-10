// National public services directory, shared by the main site and the mobile app.
// Every service is reached through the MPC API gateway and the Bomalathu e-services portal.
// Fees are illustrative placeholders, not official tariffs.

const NATIONAL_SERVICES = [
  { cat: "Identity and civil registration", icon: "🪪", agency: "National Registration Bureau (NRB)", items: [
    ["National ID replacement", 5000], ["Nzika ID wallet setup", 0], ["Birth certificate", 3000], ["Death certificate", 3000], ["Marriage certificate", 5000], ["ID verification for a partner", 0] ] },
  { cat: "Travel and immigration", icon: "🛂", agency: "Department of Immigration and Citizenship Services", items: [
    ["Passport application or renewal", 90000], ["Emergency travel document", 30000], ["Visa extension", 50000], ["Residence or work permit", 150000] ] },
  { cat: "Transport", icon: "🚗", agency: "Directorate of Road Traffic and Safety Services (DRTSS)", items: [
    ["Driving licence renewal", 25000], ["Learner's permit and test booking", 12000], ["Vehicle registration", 40000], ["Road tax and certificate of fitness", 30000], ["Traffic fine payment", 10000] ] },
  { cat: "Tax and customs", icon: "🧾", agency: "Malawi Revenue Authority (MRA)", items: [
    ["TPIN registration", 0], ["Pay income tax or VAT", 0], ["Presumptive tax for small business", 15000], ["Customs duty on a parcel", 0], ["Tax clearance certificate", 5000] ] },
  { cat: "Business", icon: "🏪", agency: "Department of the Registrar General", items: [
    ["Business name registration", 15000], ["Company registration", 60000], ["Annual return filing", 10000], ["Trademark search", 8000] ] },
  { cat: "Land and councils", icon: "🏡", agency: "Ministry of Lands; city and district councils", items: [
    ["City or district rates", 12000], ["Market fee", 500], ["Business licence", 20000], ["Building permit", 35000], ["Land search and deeds", 15000] ] },
  { cat: "Education", icon: "🎓", agency: "Ministry of Education, MANEB, NCHE, HESLGB, TEVETA", items: [
    ["MSCE / JCE exam registration", 8000], ["Exam results and certificates", 3000], ["University application (NCHE)", 10000], ["Student loan application (HESLGB)", 0], ["TEVET course enrolment", 5000], ["Post-office learning room seat", 500] ] },
  { cat: "Health", icon: "🏥", agency: "Ministry of Health; district health offices", items: [
    ["Book a clinic appointment", 0], ["Medicine delivery to post office", 1500], ["Lab sample courier", 0], ["Health passport and vaccination record", 0] ] },
  { cat: "Social protection and pensions", icon: "🤝", agency: "Social Cash Transfer Programme; public service pensions", items: [
    ["Social cash payout to wallet", 0], ["Pensioner life certificate", 0], ["Pension statement", 0], ["Disaster relief registration", 0] ] },
  { cat: "Justice and security", icon: "⚖️", agency: "Malawi Police Service; Judiciary", items: [
    ["Police clearance certificate", 5000], ["Report a lost item (police abstract)", 1000], ["Court fees and fines", 0], ["Affidavit commissioning", 2000] ] },
  { cat: "Agriculture", icon: "🌾", agency: "Ministry of Agriculture", items: [
    ["Farm input voucher redemption", 0], ["Farmer registration", 0], ["Extension advice booking", 0], ["Produce grading and market prices", 0] ] },
  { cat: "Elections and statistics", icon: "🗳️", agency: "Malawi Electoral Commission; National Statistical Office", items: [
    ["Check voter registration", 0], ["Update voter details", 0], ["Census and survey participation", 0] ] },
  { cat: "Communications", icon: "📡", agency: "MACRA; MPC Connect", items: [
    ["SIM registration check", 0], ["Community network licence", 25000], ["Post office box rental", 6000], ["Digital address registration", 0] ] },
];

const UTILITIES = [
  { id: "escom-pre", name: "ESCOM prepaid electricity", short: "ESCOM", icon: "⚡", field: "Meter number", sample: "04187653421", token: true },
  { id: "escom-post", name: "ESCOM postpaid bill", short: "ESCOM bill", icon: "💡", field: "Account number", sample: "100234567" },
  { id: "lwb", name: "Lilongwe Water Board", short: "LWB", icon: "💧", field: "Account number", sample: "LWB-445120" },
  { id: "bwb", name: "Blantyre Water Board", short: "BWB", icon: "💧", field: "Account number", sample: "BWB-778301" },
  { id: "nrwb", name: "Northern Region Water Board", short: "NRWB", icon: "💧", field: "Account number", sample: "NR-20931" },
  { id: "crwb", name: "Central Region Water Board", short: "CRWB", icon: "💧", field: "Account number", sample: "CR-55012" },
  { id: "srwb", name: "Southern Region Water Board", short: "SRWB", icon: "💧", field: "Account number", sample: "SR-31877" },
  { id: "air", name: "Airtel airtime and bundles", short: "Airtel", icon: "📱", field: "Phone number", sample: "+265 99 123 4567" },
  { id: "tnm", name: "TNM airtime and bundles", short: "TNM", icon: "📶", field: "Phone number", sample: "+265 88 123 4567" },
  { id: "tv", name: "TV subscription (DStv / GOtv)", short: "TV", icon: "📺", field: "Smartcard number", sample: "7023456781" },
  { id: "wifi", name: "MPC Connect Wi-Fi", short: "Wi-Fi", icon: "🛜", field: "Hub", sample: "Mulanje hub" },
  { id: "school", name: "School fees", short: "School", icon: "🏫", field: "Student number", sample: "STU-2026-0412" },
];
