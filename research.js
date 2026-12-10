const projects = [
  {
    name: 'GeneVISTA', kind: 'Genomic variant interpretation', theme: 'variant',
    question: 'How has the interpretation of a genetic variant changed over time?',
    summary: 'Follow a variant’s classification history in ClinVar, examine expert gene–disease evidence from ClinGen, and compare the model’s estimates for five annotation classes.',
    steps: [['ClinVar', 'Recorded history'], ['ClinGen', 'Curated evidence'], ['Model', 'Class estimates']],
    detail: 'FastAPI serves research records from SQLite. The React interface gives recorded classifications, expert evidence, and model estimates their own views so readers can trace each result to its source.',
    url: 'https://github.com/MohdNadeem8755/GeneVISTA-AI-Powered-Genomic-Variant-Interpretation-Disease-Prediction-Platform'
  },
  {
    name: 'ResistMap AI', kind: 'Antimicrobial resistance surveillance', theme: 'resistance',
    question: 'How do resistance patterns vary across bacterial cohorts?',
    summary: 'The bilingual dashboard brings together development results for four bacterial species. Researchers can explore a cohort, review model performance, and export a report.',
    steps: [['Cohort', 'Sample records'], ['Compare', 'Model evaluation'], ['Review', 'Dashboard report']],
    detail: 'Independent validation is pending. Each evaluation is shown alongside its cohort and validation status so readers can see which data support the result.',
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
