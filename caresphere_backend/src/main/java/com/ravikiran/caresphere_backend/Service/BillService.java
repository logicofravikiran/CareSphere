package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Bill;
import com.ravikiran.caresphere_backend.Repo.BillRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class BillService {

    @Autowired
    private BillRepo billRepo;

    public Bill findById(Integer id) {
        return billRepo.findById(id).orElse(null);
    }

    public List<Bill> findAll() {
        return billRepo.findAll();
    }
}
