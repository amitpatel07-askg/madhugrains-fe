// Pictures a blog post can use, by the `image` key in its data file.
import atta from '../pages/Home/img/atta.jpg';
import rice from '../pages/Home/img/rice.jpg';
import dal from '../pages/Home/img/gram-dal.jpg';
import besan from '../pages/Home/img/besan.jpg';
import daliya from '../pages/Home/img/daliya.jpg';
import hero from '../pages/Home/img/hero-grains.jpg';
import farm from '../pages/Home/img/about-farm.jpg';

// Light WebP copies for showing on the page; the JPGs above stay for Google and link previews.
import attaW from '../pages/Home/img/atta.webp';
import riceW from '../pages/Home/img/rice.webp';
import dalW from '../pages/Home/img/gram-dal.webp';
import besanW from '../pages/Home/img/besan.webp';
import daliyaW from '../pages/Home/img/daliya.webp';
import heroW from '../pages/Home/img/hero-grains.webp';
import farmW from '../pages/Home/img/about-farm.webp';

export const BLOG_IMAGES = { atta, rice, dal, besan, daliya, hero, farm };
const BLOG_PHOTOS = { atta: attaW, rice: riceW, dal: dalW, besan: besanW, daliya: daliyaW, hero: heroW, farm: farmW };
export const blogImage = (key) => BLOG_IMAGES[key] || hero;
export const blogPhoto = (key) => BLOG_PHOTOS[key] || heroW;
