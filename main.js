import { mountWorld } from './world.js';
import {loadContent,applyContent} from './content.js';
import { researchSection } from './research.js';
import { projectsSection } from './projects.js';
import { aboutSection } from './about.js';
import { certificatesSection } from './certificates.js';
import { hobbiesSection } from './hobbies.js';
import { contactSection } from './contact.js';
import { initializeMotion } from './motion.js';
const additionalProjects = `<div class="experience wrap extra-projects"><article><p class="section-kicker">MORE EXPLORATIONS / PREDICTIVE MODELING</p><h3>Transport Demand Prediction</h3><p>I used route, month, and weekend features from historical bookings to forecast passenger seat demand. I compared linear regression, random forest, and gradient boosting. The tuned random forest achieved an R² of 0.6511 and an RMSE of 5.15 seats.</p><a class="text-link" href="https://github.com/MohdNadeem8755/Data-_Science-_Capstone_Project-_-Transport-Demand-Prediction-" target="_blank" rel="noopener noreferrer">View repository ↗</a></article><article><p class="section-kicker">MORE EXPLORATIONS / MACHINE LEARNING</p><h3>Employee Performance Prediction</h3><p>A Random Forest project analyzing employee data to predict performance ratings, with preprocessing, feature selection, and model evaluation.</p><a class="text-link" href="https://github.com/MohdNadeem8755/Employee_Performance_Prediction_using_Random_Forest" target="_blank" rel="noopener noreferrer">View repository ↗</a></article></div>`;
document.querySelector('#sections').innerHTML=researchSection()+projectsSection()+additionalProjects+aboutSection()+certificatesSection()+hobbiesSection()+contactSection();
document.querySelector('#year').textContent=new Date().getFullYear();
try { applyContent(await loadContent()); } catch(error) { console.error(error); }
initializeMotion();
mountWorld(document.getElementById('home'));
