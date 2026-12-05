/* Site settings the owner can fill in without touching code. Everything here is public: it ships to every visitor, so
   never put a key, token or password in this file. Empty means "not shown": the support page and the sponsor strip
   only show a donation link, a sponsor contact or a sponsor logo when it is set here.

   donate:         [{label_ko, label_en, url}]   links to a donation page (Patreon, GitHub Sponsors, Toss, ...);
                                                  https only. Never describe these as tax-deductible.
   sponsorContact: "sponsor@example.org" or an https:// page where organisations can ask about sponsoring.
   sponsors:       [{name, url, logo, scope}]     sponsor logos; logo is a site path such as "img/sponsors/x.png"
                                                  (no outside images), scope is a list of "contests" and/or "hpho".
   contributeUrl:  an https:// page explaining how to contribute problems or translations (the support page falls
                   back to the community board when it is empty). */
window.HL_SITE_CONFIG = Object.freeze({
  donate: [],
  sponsorContact: "",
  sponsors: [],
  contributeUrl: ""
});
