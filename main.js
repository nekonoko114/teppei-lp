// GSAP/ScrollTrigger未読込時（CDN障害等）に本文が永久非表示になるSPOFを防ぐフォールバック
function blsRevealFallback() {
    document.querySelectorAll('.js-reveal').forEach((el) => {
        el.style.opacity = '1';
        el.style.visibility = 'visible';
    });
    document.querySelectorAll('.wipe-text').forEach((el) => {
        el.style.backgroundPosition = '0% 0';
    });
}
// 外部スクリプト読み込み失敗（onerror）から即座に呼べるようグローバルに公開
window.blsRevealFallback = blsRevealFallback;

// Hero 学校授業フォトのクロスフェード・スライドショー初期化（GSAP非依存）
function initHeroSlideshow() {
    const slidesContainer = document.getElementById("heroSlides");
    if (!slidesContainer) return;

    const slides = Array.from(slidesContainer.querySelectorAll(".hero-slide-img"));
    const dots = Array.from(document.querySelectorAll(".hero-dot"));
    if (slides.length <= 1) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentIndex = 0;
    let timerId = null;
    const INTERVAL_MS = 4500;

    function showSlide(nextIndex) {
        const normalized = (nextIndex + slides.length) % slides.length;
        slides.forEach((img, idx) => {
            img.classList.toggle("is-active", idx === normalized);
        });
        dots.forEach((dot, idx) => {
            const active = idx === normalized;
            dot.classList.toggle("is-active", active);
            dot.setAttribute("aria-selected", active ? "true" : "false");
        });
        currentIndex = normalized;
    }

    function stopAutoPlay() {
        if (timerId !== null) {
            clearInterval(timerId);
            timerId = null;
        }
    }

    function startAutoPlay() {
        if (prefersReducedMotion) return;
        stopAutoPlay();
        timerId = setInterval(() => {
            showSlide(currentIndex + 1);
        }, INTERVAL_MS);
    }

    dots.forEach((dot, idx) => {
        dot.addEventListener("click", () => {
            showSlide(idx);
            startAutoPlay();
        });
    });

    const pauseTargets = [
        slidesContainer.closest(".hero-media"),
        document.querySelector(".hero-photo-controls")
    ].filter(Boolean);

    pauseTargets.forEach((el) => {
        el.addEventListener("mouseenter", stopAutoPlay);
        el.addEventListener("mouseleave", startAutoPlay);
        el.addEventListener("focusin", stopAutoPlay);
        el.addEventListener("focusout", startAutoPlay);
    });

    startAutoPlay();
}

document.addEventListener("DOMContentLoaded", (event) => {
    initHeroSlideshow();
    // GSAP本体 or ScrollTriggerが何らかの理由で読み込めていない場合は、
    // アニメーションを一切実行せず即座に通常表示へフォールバックする
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
        blsRevealFallback();
        return;
    }

    // ユーザーがOS/ブラウザで「動きを減らす」設定をしている場合のガード
    // reduce設定時は .js-reveal / .wipe-text ともにアニメーションなしで最終状態を即表示する
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // GSAP ScrollTriggerの登録
    gsap.registerPlugin(ScrollTrigger);

    // 1. パララックス背景アニメーション
    // 背景の流体シェイプ（svg）をスクロール量に応じてゆっくり動かし、奥行きを演出する
    gsap.to(".js-parallax-bg svg", {
        y: "20vh", // スクロールに伴い背景を下にずらす
        ease: "none",
        scrollTrigger: {
            trigger: "body",
            start: "top top",
            end: "bottom bottom",
            scrub: true // スクロールに完全に同期させる
        }
    });

    // 2. スクロール連動型 テキスト＆要素のReveal（浮かび上がり）アニメーション
    // .js-reveal クラスを持つすべての要素に対して適用
    const revealElements = gsap.utils.toArray('.js-reveal');

    if (prefersReducedMotion) {
        // アニメーションを行わず、最終状態（表示済み）を即座に適用する
        revealElements.forEach((elem) => {
            gsap.set(elem, { autoAlpha: 1 });
        });
    } else {
        revealElements.forEach((elem) => {
            gsap.fromTo(elem,
                {
                    autoAlpha: 0 // 透明度0 & visibility: hidden
                },
                {
                    autoAlpha: 1, // 透明度1 & visibility: visible
                    duration: 1.2,
                    ease: "power3.out", // フワッとしたイージング（絵本のような優しさ）
                    scrollTrigger: {
                        trigger: elem,
                        start: "top 85%", // 画面の85%の位置まで来たら発火
                        toggleActions: "play none none reverse" // スクロールして戻ると再度隠れる（没入感維持）
                    }
                }
            );
        });
    }

    // 3. テキストの視認性保証
    // スクロール速度や端末環境に依存せず、すべての文字が常に高いコントラストで鮮明に読めるように保証
    const wipeTexts = gsap.utils.toArray('.wipe-text');
    wipeTexts.forEach((text) => {
        text.style.color = 'inherit';
    });
});
