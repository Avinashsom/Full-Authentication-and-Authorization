import { use, useContext } from "react";
import { AuthContext } from "../auth.context";
import { register } from "../services/auth.api.js"


export const useAuth = () => {

    const context = useContext(AuthContext);
    const {user,setUser,loading,setLoading} = context

    const handleRegister = async({username, email, password}) => {
        setLoading(true)
        try {
            const data = await register({
                username,
                email,
                password
            })
            setUser(data.user)

        } catch (error) {
            console.log(error)
        }finally {
            setLoading(false)
        }
    }

    return {
        user,
        loading,
        handleRegister
    }
}