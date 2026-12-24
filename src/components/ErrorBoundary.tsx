import {Component,type ErrorInfo,type ReactNode} from 'react';

type Props={children:ReactNode};
type State={failed:boolean};

export class ErrorBoundary extends Component<Props,State>{
 state:State={failed:false};
 static getDerivedStateFromError():State{return {failed:true}}
 componentDidCatch(error:Error,info:ErrorInfo){console.error('Unhandled UI error',error,info.componentStack)}
 render(){
  if(!this.state.failed)return this.props.children;
  return <main className="page"><section className="panel empty" role="alert">
   <h1>Something went wrong</h1>
   <p>حدث خطأ غير متوقع. Please reload the page to continue. يرجى إعادة تحميل الصفحة للمتابعة.</p>
   <button type="button" className="primary-btn" onClick={()=>window.location.reload()}>Reload · إعادة التحميل</button>
  </section></main>;
 }
}
