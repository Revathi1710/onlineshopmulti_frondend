import { useNavigate } from "react-router-dom";

function  Logout(){
    localStorage.removeItem('userId'); 
    localStorage.removeItem('token'); 
    localStorage.removeItem('vendorId'); // Remove vendorId
    localStorage.removeItem('vendortoken'); // Remove vendorId
   
    let navigate=useNavigate();
    navigate("/")
}
export default Logout;