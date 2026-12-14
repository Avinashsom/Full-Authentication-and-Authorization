import axios from "axios";


const api = axios.create({
  baseURL: "http://localhost:3000",
  withCredentials: true, // send cookies with every request
});

export const register = async ({ username, email, password }) => {
    try {
        const response = await api.post(
            "/api/auth/register",
            {
                username,
                email,
                password
            }
        );
        console.log(response.data);
    } catch (error) {
        console.log(error)
    } finally {
        console.log("Request completed");
    }
}