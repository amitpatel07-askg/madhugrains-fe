// Pictures a blog post can use, by the `image` key in its data file.
import atta from '../pages/Home/img/atta.jpg';
import rice from '../pages/Home/img/rice.jpg';
import dal from '../pages/Home/img/gram-dal.jpg';
import besan from '../pages/Home/img/besan.jpg';
import daliya from '../pages/Home/img/daliya.jpg';
import hero from '../pages/Home/img/hero-grains.jpg';
import farm from '../pages/Home/img/about-farm.jpg';

export const BLOG_IMAGES = { atta, rice, dal, besan, daliya, hero, farm };
export const blogImage = (key) => BLOG_IMAGES[key] || hero;
