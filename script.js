const webAppUrl = "https://script.google.com/macros/s/AKfycbzuIY8hCKXd1LH-EYA5lg3T0e5zaVKeegokJRqmKZbKhQPvqffhqYvLmsqAkP4KH8x5/exec";
const webAppUrlGrafik = "https://script.google.com/macros/s/AKfycbwgoH-npxmz7r-KN364hRkJ-8TQKpabZGBqGyVBHuFHDv742Z7bxuUL3JI4jfqEml3I4A/exec";

window.onload = () => {
  const user = localStorage.getItem("loggedInUser");
  if(user) showDashboard(user);
}

function toggleSidebar(){document.getElementById("sidebar").classList.toggle("active");}
function showLoading(show){document.getElementById("loadingOverlay").style.display = show ? "flex" : "none";}

function login(){
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  if(!username || !password){ alert("Isi semua data!"); return; }
  showLoading(true);

  fetch(webAppUrl, { method:"POST", body:JSON.stringify({username,password}) })
  .then(res => res.json())
  .then(data => {
    if(data.success){
      localStorage.setItem("loggedInUser", data.name);
      localStorage.setItem("profilEmail", data.email);
      localStorage.setItem("profilStatus", data.status);
      showDashboard(data.name);
    } else {
      showLoading(false);
      alert(data.message);
    }
  }).catch(err=>{
    showLoading(false);
    alert("Gagal login: "+err);
  });
}

function showDashboard(name){
  document.getElementById("loginForm").style.display="none";
  document.getElementById("dashboard").style.display="block";
  document.getElementById("sidebar").style.display="block";
  document.getElementById("sidebarName").innerText=name;
  document.getElementById("welcomeName").innerText="Halo, "+name;

  document.getElementById("profilNama").innerText = localStorage.getItem("loggedInUser") || "-";
  document.getElementById("profilEmail").innerText = localStorage.getItem("profilEmail") || "-";
  document.getElementById("profilStatus").innerText = localStorage.getItem("profilStatus") || "-";

  startAutoLogout(); // auto logout aktif

  showLoading(true);
  fetch(webAppUrl)
    .then(res=>res.json())
    .then(data=>{
      if(data.total_anggota){
        document.getElementById("totalAnggota").innerText = data.total_anggota+" Orang";
        document.getElementById("anggotaAktif").innerText = data.anggota_aktif+" Orang";
        document.getElementById("acaraTerdekat").innerText = data.acara_terdekat;

        const tbody=document.getElementById("tableAnggota");
        tbody.innerHTML="";
        data.anggota.forEach(a=>{
          tbody.innerHTML+=`<tr><td>${a.nama}</td><td>${a.email}</td><td>${a.status}</td></tr>`;
        });

        const ul=document.getElementById("listPengumuman");
        ul.innerHTML="";
        data.pengumuman.forEach(p=>{ ul.innerHTML+=`<li>${p}</li>`; });

        const status = (localStorage.getItem("profilStatus") || "").toLowerCase();
        let kasLink = "";
        if(status==="admin"||status==="bendahara") kasLink="kas.html";
        else if(status==="anggota") kasLink="kasanggota.html";
        if(kasLink){
          const menuList=document.getElementById("menuList");
          if(!document.getElementById("kasMenu")){
            const li=document.createElement("li");
            li.id="kasMenu";
            li.innerHTML=`<a href="${kasLink}">💰 Kas Vigpro</a>`;
            menuList.insertBefore(li,menuList.lastElementChild);
          }
        }
      }

      fetch(webAppUrlGrafik).then(res=>res.json()).then(grafik=>{
        if(grafik.ranking){
          renderTop3(grafik.ranking);
          renderGrafikTeraktif(grafik.ranking);
        }
        showLoading(false);
      }).catch(err=>{console.error("Gagal ambil grafik:",err); showLoading(false);});
    })
    .catch(err=>{console.error("Error ambil data dashboard:",err); showLoading(false);});
}

// === Render Top 3 ===
function renderTop3(ranking){
  const top3 = ranking.slice(0,3);
  const tbody = document.getElementById("tableTop3");
  tbody.innerHTML = "";
  const medals = ["🥇","🥈","🥉"];
  top3.forEach((r,i)=>{
    tbody.innerHTML += `
      <tr class="rank-${i+1}">
        <td style="font-size:20px">${medals[i]}</td>
        <td>${r.nama}</td>
        <td>${r.total} kali</td>
      </tr>`;
  });
}

// === Plugin Glow untuk hover point ===
const glowPointPlugin = {
  id: "glowPoint",
  afterDatasetsDraw(chart) {
    const ctx = chart.ctx;
    const active = chart.getActiveElements();
    if (active.length > 0) {
      active.forEach((element) => {
        const dataset = chart.data.datasets[element.datasetIndex];
        const { x, y } = element.element;
        ctx.save();
        ctx.shadowColor = "rgba(16,185,129,0.8)";
        ctx.shadowBlur = 20;
        ctx.fillStyle = dataset.pointHoverBackgroundColor || "#3b82f6";
        ctx.beginPath();
        ctx.arc(x, y, dataset.pointHoverRadius || 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }
  }
};

function renderGrafikTeraktif(ranking){
  const labels = ranking.map(r => r.nama);
  const totals = ranking.map(r => r.total);
  const ctx = document.getElementById("chartTeraktif").getContext("2d");

  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, "rgba(59,130,246,0.6)");
  gradient.addColorStop(1, "rgba(59,130,246,0.05)");

  // shadow garis
  const originalStroke = ctx.stroke;
  ctx.stroke = function(){
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;
    originalStroke.apply(this, arguments);
    ctx.restore();
  };

  new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [{
        label: "Jumlah Kehadiran",
        data: totals,
        fill: true,
        backgroundColor: gradient,
        borderColor: "#2563eb",
        borderWidth: 3,
        tension: 0.35,
        pointBackgroundColor: "#10b981",
        pointBorderColor: "#065f46",
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 10,
        pointHoverBackgroundColor: "#2563eb",
        pointHoverBorderColor: "#1e40af"
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: true,
          position: "top",
          labels: { color: "#1e293b", font: { weight: "600" } }
        },
        title: {
          display: true,
          text: "📈 Grafik Akurasi",
          font: { size: 20, weight: "bold" },
          color: "#1e293b",
          padding: { top: 15, bottom: 20 }
        },
        tooltip: {
          enabled: true,
          usePointStyle: true,
          mode: "nearest",
          intersect: true,
          backgroundColor: "rgba(30,41,59,0.9)",
          titleFont: { size: 14, weight: "bold" },
          bodyFont: { size: 13 },
          padding: 10,
          callbacks: {
            labelPointStyle: () => ({ pointStyle: "circle", rotation: 0 }),
            label: (ctx) => ` ${ctx.raw} kali hadir`
          }
        },
        datalabels: {
          display: true,
          anchor: "end",
          align: "top",
          color: "#1e293b",
          font: { weight: "bold" }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1, color: "#374151" },
          grid: { color: "#e5e7eb" }
        },
        x: {
          ticks: { color: "#374151", font: { weight: "500" } },
          grid: { display: false }
        }
      },
      interaction: { mode: "nearest", axis: "x", intersect: true },
      animation: {
        duration: 1000,
        easing: "easeOutElastic",
        delay: (ctx) => ctx.type === "data" ? ctx.dataIndex * 120 : 0
      }
    },
    plugins: [ChartDataLabels, glowPointPlugin]
  });
}

function logout(){
  localStorage.removeItem("loggedInUser");
  localStorage.removeItem("profilEmail");
  localStorage.removeItem("profilStatus");
  location.reload();
}

// === AUTO LOGOUT (5 menit diam-diam) ===
let autoLogoutTimer;
const autoLogoutDuration = 5 * 60 * 1000;

function resetAutoLogout(){
  clearTimeout(autoLogoutTimer);
  autoLogoutTimer = setTimeout(()=>{ logout(); }, autoLogoutDuration);
}

function startAutoLogout(){
  resetAutoLogout();
  ["click","mousemove","keypress","scroll","touchstart"].forEach(evt=>{
    document.addEventListener(evt, resetAutoLogout);
  });
}
