'use client';

import { useEffect, useState } from "react";
import api from "@/services/api";


interface User {

id:number;
first_name:string;
last_name:string;
email:string;
phone:string;
role:string;

}



export default function UserManagement(){


const [users,setUsers] = useState<User[]>([]);


const [form,setForm] = useState({

first_name:"",
last_name:"",
email:"",
phone:"",
role:"customer"

});



const [editId,setEditId] = useState<number|null>(null);





// GET USERS

const loadUsers = async()=>{


try{

const response = await api.get("/users/");

setUsers(response.data);


}

catch(error){

console.log(error);

}


}





useEffect(()=>{


loadUsers();


},[]);







// CREATE + UPDATE

const saveUser = async()=>{


try{


if(editId){


await api.put(`/users/${editId}/`,form);


}

else{


await api.post("/users/",form);


}



setForm({

first_name:"",
last_name:"",
email:"",
phone:"",
role:"customer"

});


setEditId(null);


loadUsers();


}


catch(error){

console.log(error);

}



}







// DELETE

const deleteUser = async(id:number)=>{


await api.delete(`/users/${id}/`);


loadUsers();


}






return (

<div className="p-8">


<h1 className="text-3xl font-bold mb-6">

User Management

</h1>




<div className="grid gap-3 mb-8">



<input

placeholder="First Name"

className="border p-2"

value={form.first_name}

onChange={
e=>setForm({...form,first_name:e.target.value})
}

/>




<input

placeholder="Last Name"

className="border p-2"

value={form.last_name}

onChange={
e=>setForm({...form,last_name:e.target.value})
}

/>




<input

placeholder="Email"

className="border p-2"

value={form.email}

onChange={
e=>setForm({...form,email:e.target.value})
}

/>




<input

placeholder="Phone"

className="border p-2"

value={form.phone}

onChange={
e=>setForm({...form,phone:e.target.value})
}

/>




<select

className="border p-2"

value={form.role}

onChange={
e=>setForm({...form,role:e.target.value})
}

>


<option value="customer">

Customer

</option>


<option value="vendor">

Vendor

</option>


<option value="admin">

Admin

</option>



</select>





<button

onClick={saveUser}

className="bg-[#991B1B] text-white p-3 rounded"


>


{
editId
?
"Update User"
:
"Add User"
}



</button>



</div>







<table className="w-full border">


<thead>

<tr>

<th className="border p-2">
Name
</th>


<th className="border p-2">
Email
</th>


<th className="border p-2">
Role
</th>


<th className="border p-2">
Action
</th>


</tr>

</thead>



<tbody>


{
users.map(user=>(


<tr key={user.id}>


<td className="border p-2">

{user.first_name} {user.last_name}

</td>



<td className="border p-2">

{user.email}

</td>



<td className="border p-2">

{user.role}

</td>



<td className="border p-2">


<button

className="mr-3 text-blue-600"


onClick={()=>{


setEditId(user.id);


setForm({

first_name:user.first_name,

last_name:user.last_name,

email:user.email,

phone:user.phone,

role:user.role

});


}}


>

Edit

</button>





<button

className="text-red-600"

onClick={()=>deleteUser(user.id)}

>

Delete

</button>



</td>



</tr>


))

}



</tbody>


</table>


</div>


);


}