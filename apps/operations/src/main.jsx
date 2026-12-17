import React from 'react';
import {createRoot} from 'react-dom/client';
import {Provider} from './store.jsx';
import App from './App.jsx';
import './style.css';
class ErrorBoundary extends React.Component{state={failed:false};static getDerivedStateFromError(){return{failed:true};}render(){return this.state.failed?<main className="startup-error"><h1>تعذر فتح لوحة العمل</h1><p>Could not open the workspace. Reload to try again.</p><button onClick={()=>location.reload()}>إعادة التحميل · Reload</button></main>:this.props.children;}}
createRoot(document.getElementById('root')).render(<ErrorBoundary><Provider><App/></Provider></ErrorBoundary>);
