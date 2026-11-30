import React from 'react';
export class ErrorBoundary extends React.Component {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(!this.state.failed) return this.props.children;
  return <section className="academy-error" role="alert">
   <h1>This section could not load.</h1>
   <p>Reload the page to retry. Learning progress stored in this browser will be retained.</p>
   <button onClick={()=>window.location.reload()}>Reload page</button>
   <a href="#home" onClick={()=>this.setState({failed:false})}>Return home</a>
  </section>;
 }
}
