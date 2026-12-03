package com.ravikiran.caresphere_backend.Repo;

import com.ravikiran.caresphere_backend.Model.Bill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BillRepo extends JpaRepository<Bill,Integer> {
}
