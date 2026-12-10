const projects = [
  {
    name: 'GeneVISTA', kind: 'Genomic variant interpretation', theme: 'variant',
    question: 'Ek genetic variant ki classification waqt ke saath kaise badli?',
    summary: 'GeneVISTA mein researcher ClinVar ki classification history dekh sakta hai, ClinGen ka gene–disease evidence padh sakta hai aur five-class model ke estimates compare kar sakta hai.',
    steps: [['ClinVar', 'Recorded history'], ['ClinGen', 'Curated evidence'], ['Model', 'Class estimates']],
    detail: 'FastAPI aur SQLite research records serve karte hain. React interface mein recorded classification, expert evidence aur model estimate alag views mein dikhte hain.',
    url: 'https://github.com/MohdNadeem8755/GeneVISTA-AI-Powered-Genomic-Variant-Interpretation-Disease-Prediction-Platform'
  },
  {
    name: 'ResistMap AI', kind: 'Antimicrobial resistance surveillance', theme: 'resistance',
    question: 'Alag bacterial cohorts mein resistance patterns kaise compare hote hain?',
    summary: 'Hindi aur English research dashboard chaar bacterial species ke development results ek jagah dikhata hai. Researcher cohort explore kar sakta hai, model evaluation dekh sakta hai aur report export kar sakta hai.',
    steps: [['Cohort', 'Sample records'], ['Compare', 'Model evaluation'], ['Review', 'Dashboard report']],
    detail: 'Independent validation abhi pending hai. Dashboard development results aur validation status saath dikhata hai, taaki reader har result ko uske cohort ke context mein samajh sake.',
    url: 'https://github.com/MohdNadeem8755/Resistmap_AI'
  }
];
export function researchSection() {
  return '<section id="research" class="section wrap"><div class="section-head"><div><p class="section-kicker">APPLIED MACHINE LEARNING</p><h2>Research projects</h2></div></div><div class="research-grid">' + projects.map(project => `
    <article class="research-card ${project.theme}">
      <div class="research-diagram"><p>${project.kind}</p><ol>${project.steps.map(([name, detail]) => `<li><b>${name}</b><small>${detail}</small></li>`).join('')}</ol></div>
      <div class="research-copy"><h3>${project.name}</h3><p><strong>${project.question}</strong></p><p>${project.summary}</p><details><summary>Workflow details</summary><p>${project.detail}</p></details>
      <a class="text-link" href="${project.url}">Open repository ↗</a></div>
    </article>`).join('') + '</div></section>';
}
