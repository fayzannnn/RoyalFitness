import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";
import { hasActiveMembership } from "../membershipPlans";
import { Button, Card, Container, CountUp, Marquee, Reveal } from "./ui";

const SERVICES = [
  { img: "/images/service1.jpg", label: "Physical Fitness" },
  { img: "/images/service2.jpg", label: "Strength Training" },
  { img: "/images/service3.jpg", label: "Weight Gain" },
  { img: "/images/service4.jpg", label: "Weightlifting" },
  { img: "/images/service5.jpg", label: "Cardio" },
  { img: "/images/service6.jpg", label: "Zumba" },
];

const DEFAULT_REVIEWS = [
  { img: "/images/client1.jpg", fullname: "John D.", rating: 5, text: "Joining Royal Fitness has been life-changing! The trainers are incredibly knowledgeable, and they truly care about your progress. I feel stronger, healthier, and more confident than ever." },
  { img: "/images/client2.jpg", fullname: "Joe M.", rating: 5, text: "I signed up and saw a huge improvement in my fitness and mindset. The energy at the gym is next level — every session feels like a win!" },
  { img: "/images/client3.jpg", fullname: "Johnny K.", rating: 5, text: "Best gym I've ever joined. Friendly staff, modern equipment, and a community that actually motivates you to show up every single day." },
];

const PLANS = [
  { name: "BASICS", plan: "Basic", price: 10000, perks: ["Smart Workout Plan", "At Home Workout"] },
  { name: "PRO", plan: "Pro", price: 14000, perks: ["PRO GYMs Access", "Smart Workout Plan", "At Home Workout"], featured: true },
  { name: "PREMIUM", plan: "Premium", price: 20000, perks: ["ELITE GYMs Access", "Smart Workout Plan", "At Home Workout"] },
];

export default function Landing() {
  const navigate = useNavigate();
  const aboutSectionRef = useRef(null);
  const aboutBackgroundRef = useRef(null);
  const [liveReviews, setLiveReviews] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [marqueeRepeats, setMarqueeRepeats] = useState(1);
  const [reviewsTouching, setReviewsTouching] = useState(false);

  useEffect(() => {
    API.get("/api/reviews/public")
      .then(res => {
        if (Array.isArray(res.data) && res.data.length > 0) setLiveReviews(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const section = aboutSectionRef.current;
    const background = aboutBackgroundRef.current;
    if (!section || !background) {
      return undefined;
    }

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frameId = 0;
    let isListening = false;
    const updateParallax = () => {
      if (frameId || !isListening || motionPreference.matches) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = 0;
        if (!isListening || motionPreference.matches) return;
        const bounds = section.getBoundingClientRect();
        const travel = window.innerHeight + bounds.height;
        const progress = Math.max(0, Math.min(1, (window.innerHeight - bounds.top) / travel));
        const offset = (progress - 0.5) * 40;
        background.style.transform = `translate3d(0, ${offset}px, 0)`;
      });
    };

    const stopParallax = () => {
      if (isListening) {
        window.removeEventListener("scroll", updateParallax);
        window.removeEventListener("resize", updateParallax);
        isListening = false;
      }
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
      background.style.removeProperty("transform");
    };
    const startParallax = () => {
      if (isListening || motionPreference.matches) return;
      isListening = true;
      window.addEventListener("scroll", updateParallax, { passive: true });
      window.addEventListener("resize", updateParallax);
      updateParallax();
    };
    const handleMotionPreferenceChange = () => {
      if (motionPreference.matches) stopParallax();
      else startParallax();
    };

    if (motionPreference.addEventListener) {
      motionPreference.addEventListener("change", handleMotionPreferenceChange);
    } else {
      motionPreference.addListener(handleMotionPreferenceChange);
    }
    startParallax();
    return () => {
      stopParallax();
      if (motionPreference.removeEventListener) {
        motionPreference.removeEventListener("change", handleMotionPreferenceChange);
      } else {
        motionPreference.removeListener(handleMotionPreferenceChange);
      }
    };
  }, []);

  const handleJoinNow = async plan => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login or sign up first to proceed with payment.");
      navigate("/login");
      return;
    }
    try {
      const res = await API.get("/api/payments");
      const payments = Array.isArray(res.data) ? res.data : [];
      if (hasActiveMembership(payments)) {
        alert("You have already purchased a plan ✅");
        navigate("/user");
      } else if (payments.some(payment => payment.status !== "pending")) {
        navigate("/user?section=plans");
      } else {
        navigate(`/payment?plan=${encodeURIComponent(plan)}`);
      }
    } catch (err) {
      console.error(err);
      alert("Error checking payment status");
    }
  };

  const handleBookClass = () => navigate("/book");
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("loggedUser");
    localStorage.removeItem("isLoggedIn");
    window.location.reload();
  };

  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
  const loggedUser = localStorage.getItem("loggedUser");
  const reviews = liveReviews.length > 0 ? liveReviews : DEFAULT_REVIEWS;
  const shiftedReviews = reviews.length > 1
    ? reviews.slice(2).concat(reviews.slice(0, 2))
    : reviews;

  useEffect(() => {
    const updateRepeats = () => {
      const cardWidth = window.matchMedia("(max-width: 639px)").matches ? 320 : 400;
      const repeats = Math.max(1, Math.ceil(
        (window.innerWidth + 1) / (Math.max(1, reviews.length) * cardWidth)
      ));
      setMarqueeRepeats(repeats);
    };

    updateRepeats();
    window.addEventListener("resize", updateRepeats);
    return () => window.removeEventListener("resize", updateRepeats);
  }, [reviews.length]);

  const renderReviewCard = (review, reviewIndex, repeatIndex, halfIndex, direction) => {
    const name = review.fullname || "Royal Fitness member";
    const avatar = review.profilePhoto || review.img;
    const ratingValue = Number(review.rating);
    const rating = Number.isFinite(ratingValue)
      ? Math.max(0, Math.min(5, Math.round(ratingValue)))
      : 5;
    const duplicate = halfIndex === 1 || repeatIndex > 0;

    return (
      <Card
        as="li"
        className="ln-review-card"
        key={`${direction}-${halfIndex}-${repeatIndex}-${review._id || `${name}-${reviewIndex}`}`}
        aria-hidden={duplicate ? "true" : undefined}
      >
        <div className="ln-review-top">
          <div className="ln-review-avatar-frame">
            <span className="ln-review-avatar-initials" aria-hidden="true">{name[0].toUpperCase()}</span>
            {avatar && (
              <img
                className="ln-review-avatar"
                src={avatar}
                alt={name}
                loading="lazy"
                onError={event => event.currentTarget.remove()}
              />
            )}
          </div>
          <div className="ln-review-meta">
            <h3 className="ln-review-name">{name}</h3>
            <span className="ln-review-stars" role="img" aria-label={`${rating} out of 5 stars`}>
              {"★".repeat(rating)}
            </span>
          </div>
        </div>
        <blockquote className="ln-review-quote">{review.text}</blockquote>
      </Card>
    );
  };

  const renderReviewRow = (items, direction) => (
    <Reveal
      className="ln-review-marquee-reveal"
      delay={0.2}
      aria-hidden={direction === "t2" ? "true" : undefined}
    >
      <div
        className={`ln-review-marquee ${reviewsTouching ? "is-touching" : ""}`}
        onTouchStart={() => setReviewsTouching(true)}
        onTouchEnd={() => setReviewsTouching(false)}
        onTouchCancel={() => setReviewsTouching(false)}
      >
        <div className={`ln-review-marquee-track ${direction}`}>
          {[0, 1].map(halfIndex => (
            <ul
              className="ln-review-marquee-half"
              key={`${direction}-half-${halfIndex}`}
              aria-hidden={halfIndex === 1 ? "true" : undefined}
            >
              {Array.from({ length: marqueeRepeats }, (_, repeatIndex) => (
                <React.Fragment key={`${direction}-${halfIndex}-repeat-${repeatIndex}`}>
                  {items.map((review, reviewIndex) =>
                    renderReviewCard(review, reviewIndex, repeatIndex, halfIndex, direction)
                  )}
                </React.Fragment>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </Reveal>
  );

  const featuredReview = reviews.find(review =>
    typeof review.text === "string" && review.text.toLowerCase().includes("best gym i've ever joined.")
  ) || DEFAULT_REVIEWS[2];
  const featuredQuote = featuredReview.text.match(/best gym i've ever joined\./i)?.[0] || "Best gym I've ever joined.";
  const featuredRating = Math.max(1, Math.min(5, Number(featuredReview.rating) || 5));

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className={`ln-header ${menuOpen ? "menu-open" : ""}`}>
        <Container className="ln-header-inner">
          <a href="#home" className="ln-logo" onClick={closeMenu}>ROYAL <span>FITNESS</span></a>
          <nav id="landing-navigation" aria-label="Main navigation">
            <ul className="ln-nav">
              {[
                ["Home", "#home"],
                ["Services", "#service"],
                ["About", "#about"],
                ["Pricing", "#plans"],
                ["Reviews", "#reviews"],
              ].map(([label, href]) => (
                <li key={href}><a href={href} onClick={closeMenu}>{label}</a></li>
              ))}
            </ul>
          </nav>
          <div className="ln-header-right">
            {isLoggedIn ? (
              <>
                <span className="ln-welcome">Welcome, {loggedUser}</span>
                <Button variant="secondary" className="ln-btn-outline" onClick={logout}>Logout</Button>
              </>
            ) : (
              <Button as={Link} to="/login" className="ln-btn">Sign up →</Button>
            )}
            <button
              type="button"
              className="ln-menu-toggle"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="landing-navigation"
              onClick={() => setMenuOpen(open => !open)}
            >
              {menuOpen ? "×" : "☰"}
            </button>
          </div>
        </Container>
      </header>

      <main>
        <section className="ln-hero" id="home">
          <Container className="ln-hero-grid">
            <Reveal className="ln-hero-text">
              <p className="ln-hero-eyebrow">ROYAL FITNESS CLUB</p>
              <h1 className="ln-hero-h1">
                <span className="ln-headline-line">BUILD YOUR</span><br />
                <span className="ln-outline">DREAM</span><br />
                <span className="ln-headline-line">PHYSIQUE</span>
              </h1>
              <p className="ln-hero-sub">
                World-class equipment, elite trainers, and a community that pushes you further.
              </p>
              <div className="ln-hero-actions">
                <Button as="a" href="#plans" className="ln-btn ln-btn-join">Join Now →</Button>
                <div className="ln-member-stat"><strong>500+</strong>Happy Members</div>
              </div>
            </Reveal>

            <Reveal className="ln-hero-visual" delay={0.2}>
              <div className="ln-hero-img">
                <img src="/images/hero.png" alt="Athlete training at Royal Fitness" fetchPriority="high" />
              </div>
              <div className="ln-spin-badge" aria-hidden="true">
                <svg viewBox="0 0 120 120">
                  <defs><path id="ln-badge-circle" d="M60 60 m-58 0 a58 58 0 1 1 116 0 a58 58 0 1 1 -116 0" /></defs>
                  <text>
                    <textPath href="#ln-badge-circle" textLength="360" lengthAdjust="spacing">
                      ROYAL FITNESS CLUB • BUILD YOUR DREAM •{" "}
                    </textPath>
                  </text>
                </svg>
              </div>
              <div className="ln-rated-chip"><span className="ln-rated-stars" aria-label="5 stars">★★★★★</span>Rated by members</div>
            </Reveal>
          </Container>
        </section>

        <Marquee />

        <section className="ln-services-section" id="service">
          <Container>
            <Reveal>
              <div className="ln-services-heading">
                <p className="ln-services-eyebrow">WHAT WE OFFER</p>
                <h2>OUR <span>SERVICES</span></h2>
              </div>
            </Reveal>
          </Container>
          <div className="ln-services-carousel" role="region" aria-label="Our services carousel">
            <div className="ln-services-track">
              {[false, true].map(isDuplicate => (
                <div
                  className="ln-services-set"
                  key={isDuplicate ? "duplicate" : "original"}
                  role="list"
                  aria-hidden={isDuplicate ? "true" : undefined}
                >
                  {SERVICES.map((service, index) => (
                    <article
                      className="ln-services-card"
                      key={service.label}
                      role="listitem"
                    >
                      <img src={service.img} alt={service.label} loading="lazy" />
                      <div className="ln-services-card-number" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </div>
                      <h3>{service.label}</h3>
                    </article>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          className="ln-about"
          id="about"
          aria-labelledby="ln-about-heading"
          ref={aboutSectionRef}
        >
          <img
            ref={aboutBackgroundRef}
            className="ln-about-background"
            src="/images/about.jpg"
            alt=""
            loading="lazy"
          />
          <div className="ln-about-overlay" aria-hidden="true" />
          <Container className="ln-about-inner">
            <div className="ln-about-copy">
              <Reveal as="p" className="ln-about-reveal ln-about-eyebrow" delay={0}>
                WHY US
              </Reveal>
              <Reveal as="h2" className="ln-about-reveal ln-about-heading" id="ln-about-heading" delay={0.12}>
                WHY CHOOSE <span>US?</span>
              </Reveal>
              <Reveal as="p" className="ln-about-reveal ln-about-description" delay={0.24}>
                World-class equipment, elite trainers, and a community that pushes you further.
              </Reveal>
              <Reveal className="ln-about-reveal ln-about-action" delay={0.36}>
                <Button onClick={handleBookClass} className="ln-about-cta">
                  Book Free Class →
                </Button>
              </Reveal>
              <Reveal as="blockquote" className="ln-about-reveal ln-about-quote" delay={0.48}>
                <p>{featuredQuote}</p>
                <cite>
                  {featuredReview.fullname || "Johnny K."}{" "}
                  <span role="img" aria-label={`${featuredRating} out of 5 stars`}>
                    {"★".repeat(featuredRating)}
                  </span>
                </cite>
              </Reveal>
            </div>
            <ul className="ln-about-features" aria-label="Why choose Royal Fitness">
              {[
                {
                  label: "Good fitness environment",
                  icon: <path d="M20 6 9 17l-5-5" />,
                },
                {
                  label: "Modern equipment",
                  icon: <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />,
                },
                {
                  label: "Professional trainers",
                  icon: (
                    <>
                      <circle cx="9" cy="8" r="3" />
                      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 5a3 3 0 0 1 0 6M21 20c0-2.5-1.5-4.6-3.6-5.6" />
                    </>
                  ),
                },
                {
                  label: "Great atmosphere",
                  icon: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
                },
              ].map((feature, index) => (
                <Reveal
                  as="li"
                  className="ln-about-feature"
                  delay={index * 0.15}
                  key={feature.label}
                >
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#a3e635"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {feature.icon}
                  </svg>
                  <span>{feature.label}</span>
                </Reveal>
              ))}
            </ul>
          </Container>
        </section>

        <section className="ln-plans" id="plans" aria-labelledby="ln-plans-heading">
          <Container className="ln-plans-inner">
            <Reveal className="ln-plans-header">
              <div className="ln-plans-heading-copy">
                <p className="ln-plans-eyebrow">MEMBERSHIP</p>
                <h2 className="ln-plans-heading" id="ln-plans-heading">
                  OUR <span>PLANS</span>
                </h2>
              </div>
              <p className="ln-plans-description">Pick the level that fits your goals. Step up anytime.</p>
            </Reveal>
            <div className="ln-plans-grid">
              {PLANS.map((plan, index) => {
                const planId = `ln-plan-${plan.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

                return (
                  <Reveal
                    className={`ln-plan-reveal ${plan.featured ? "is-featured" : ""}`}
                    key={plan.name}
                    delay={index * 0.2}
                  >
                    {plan.featured && (
                      <div className="ln-plan-popular">
                        <span>MOST POPULAR</span>
                      </div>
                    )}
                    <Card
                      as="article"
                      className={`ln-plan-card ln-plan-card-${plan.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")} ${plan.featured ? "featured" : ""}`}
                      aria-labelledby={`${planId}-name`}
                    >
                      <h3 className="ln-plan-name" id={`${planId}-name`}>{plan.name}</h3>
                      <p className="ln-plan-price" aria-describedby={`${planId}-period`}>
                        <CountUp value={plan.price} prefix="₹" duration={1200} />
                      </p>
                      <p className="ln-plan-period" id={`${planId}-period`}>per month</p>
                      <div className="ln-plan-divider" />
                      <ul className="ln-plan-perks">
                        {plan.perks.map((perk, featureIndex) => (
                          <li key={`${perk}-${featureIndex}`}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="#a3e635" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="ln-plan-button-wrap">
                        <Button
                          variant={plan.featured ? "primary" : "secondary"}
                          className={`ln-plan-btn ${plan.featured ? "ln-plan-btn-solid" : "ln-plan-btn-outline"}`}
                          onClick={() => handleJoinNow(plan.plan)}
                        >
                          Join Now →
                        </Button>
                      </div>
                    </Card>
                  </Reveal>
                );
              })}
            </div>
          </Container>
        </section>

        <section className="ln-reviews" id="reviews" aria-labelledby="ln-reviews-heading">
          <Container className="ln-reviews-header-container">
            <Reveal className="ln-reviews-header">
              <p className="ln-reviews-eyebrow">TESTIMONIALS</p>
              <h2 className="ln-reviews-heading" id="ln-reviews-heading">
                OUR CLIENT&apos;S <span>REVIEWS...</span>
              </h2>
              <div className="ln-review-member-stat">
                <div className="ln-avatar-stack" role="group" aria-label="Member avatars">
                  <img className="ln-avatar-stack-img" src="/images/client1.jpg" alt="John D." loading="lazy" />
                  <img className="ln-avatar-stack-img" src="/images/client2.jpg" alt="Joe M." loading="lazy" />
                  <img className="ln-avatar-stack-img" src="/images/client3.jpg" alt="Johnny K." loading="lazy" />
                  <div className="ln-avatar-more" aria-hidden="true">+</div>
                </div>
                <div className="ln-review-member-copy">
                  <span className="ln-member-count">500+</span>
                  <span className="ln-member-label">Happy Members</span>
                </div>
              </div>
            </Reveal>
          </Container>
          <div className="ln-reviews-marquees">
            {renderReviewRow(reviews, "t1")}
            {renderReviewRow(shiftedReviews, "t2")}
          </div>
        </section>
      </main>

      <footer className="ln-footer">
        <Container className="ln-footer-inner">
          <div className="ln-footer-logo">ROYAL FITNESS</div>
          <div className="ln-footer-socials">
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" className="ln-social-link" aria-label="Instagram">ig</a>
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" className="ln-social-link" aria-label="Facebook">fb</a>
            <a href="https://www.twitter.com/" target="_blank" rel="noreferrer" className="ln-social-link" aria-label="Twitter">tw</a>
          </div>
          <p className="ln-copyright">© Royal Fitness 2026 — All Rights Reserved</p>
        </Container>
      </footer>
    </>
  );
}
