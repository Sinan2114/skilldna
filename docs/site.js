for (const button of document.querySelectorAll('.command button')) {
  button.hidden=false;
  button.addEventListener('click',async()=>{
    const code=button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent='Copied';
    } catch {
      const range=document.createRange();
      range.selectNodeContents(code);
      const selection=getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent='Selected';
    }
    clearTimeout(button.timer);
    button.timer=setTimeout(()=>button.textContent='Copy',2300);
  });
}
