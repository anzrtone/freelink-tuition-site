// Header and footer for the direction-E page mockups. <body data-page="posts"> marks the current page.
const PAGES = [
  ['posts', 'Posts', 'e-posts.html'],
  ['match', 'Match', 'e-match.html'],
  ['studio', 'Studio', 'e-studio.html'],
  ['headhunting', 'Headhunting', 'e-headhunting.html'],
  ['about', 'About', 'e-about.html'],
  ['login', 'Log in', 'e-login.html'],
];
const cur = document.body.dataset.page || '';
const logo = '<a href="e-search-first.html" aria-label="FreeLink Tuition, home"><span class="fl-logo" role="img" aria-label="FreeLink Tuition"></span></a>';
document.body.insertAdjacentHTML('afterbegin', `
  <div class="mock-flag">Direction E · ${document.title.replace(/^E · /, '')} · mockup, not the live site · <a href="index.html">all mockups</a></div>
  <header class="e-hd"><div class="wrap">${logo}
    <nav aria-label="Main">${PAGES.map(([k, l, h]) => `<a href="${h}"${k === cur ? ' aria-current="page"' : ''}>${l}</a>`).join('')}<a class="post" href="e-post-tuition.html"><span data-i="pen"></span>Post a tuition</a></nav>
    <div class="menu"><a class="post" href="e-post-tuition.html">Post a tuition</a><button type="button"><span data-i="grid"></span> Menu</button></div>
  </div></header>`);
document.body.insertAdjacentHTML('beforeend', `
  <footer class="e-ft"><div class="wrap">
    <div class="l1"><b>FreeLink Tuition</b><span>Tutors keep their whole salary.</span><a href="#"><img class="wa-ico" src="../../../assets/img/brand/whatsapp.svg" alt="">01963774455</a><a href="#"><span data-i="mail"></span>freelinktuitions@gmail.com</a></div>
    <div class="l2"><a href="e-posts.html">Posts</a><a href="e-join-tutor.html">Become a tutor</a><a href="e-post-tuition.html">Post a tuition</a><a href="e-match.html">Match</a><a href="e-studio.html">Studio</a><a href="e-headhunting.html">Headhunting</a><a href="e-about.html">About</a><a href="#">Privacy</a><a href="#">Refunds</a><span><span data-i="pin"></span>Dhaka, Bangladesh</span></div>
  </div></footer>`);
